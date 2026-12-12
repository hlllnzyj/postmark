<?php
// New postcards go straight to the public collection. Older private drafts stay separate.
ini_set('display_errors', '0');
$cli = PHP_SAPI === 'cli';
if (!$cli) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
}

function failRequest($code, $message) {
    if (PHP_SAPI === 'cli') {
        fwrite(STDERR, $message . PHP_EOL);
        exit(1);
    }
    http_response_code($code);
    echo json_encode(['error' => $message]);
    exit;
}

// Both copies of POSTMARK share one public configuration file.
if (!$cli) {
    $config = json_decode(file_get_contents(__DIR__ . '/postbox.json'), true);
    $pages = $config['githubPagesOrigin'] ?? '';
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $scheme = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http';
    $local = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');
    header('Vary: Origin');

    if ($origin !== '' && $origin !== $local) {
        if ($origin === 'null' || $origin !== $pages) {
            failRequest(403, 'Unrecognized site.');
        }
        header('Access-Control-Allow-Origin: ' . $pages);
    }

    // A browser checks permissions before sending JSON from GitHub Pages.
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type');
        header('Access-Control-Max-Age: 600');
        http_response_code(204);
        exit;
    }
}

// i6 stores public web files under /web and private files under /home.
umask(0077);
$folder = getenv('POSTMARK_DATA_DIR') ?: '/home/' . get_current_user() . '/.postmark';
if (!is_dir($folder) && !@mkdir($folder, 0700) && !is_dir($folder)) {
    failRequest(503, 'Private storage unavailable.');
}
if (!is_writable($folder)) failRequest(503, 'Private storage unavailable.');

function cardsIn($state) {
    global $folder;
    return glob($folder . '/' . $state . '-*.json') ?: [];
}

function readCard($file) {
    return json_decode(file_get_contents($file), true);
}

// The Letter page has a separate photo mailbox and removal command.
if (($cli && in_array($argv[1] ?? '', ['letters', 'remove-letter'], true)) ||
    (!$cli && isset($_GET['letters']))) {
    require __DIR__ . '/letters.php';
    exit;
}

if ($cli) {
    $action = $argv[1] ?? 'pending';
    if (in_array($action, ['pending', 'approved'], true)) {
        foreach (cardsIn($action) as $file) {
            $card = readCard($file);
            // Escape control characters in terminal output.
            echo $card['id'] . '  ' . $card['photo'] . PHP_EOL;
            echo json_encode([$card['note'], $card['signature']], JSON_UNESCAPED_UNICODE) . PHP_EOL;
        }
        exit;
    }
    $id = $argv[2] ?? '';
    if (!preg_match('/^[a-f0-9]{16}$/D', $id) ||
        !in_array($action, ['approve', 'reject', 'remove'], true)) {
        failRequest(400, 'Use pending, approved, approve ID, reject ID or remove ID.');
    }
    $pending = "$folder/pending-$id.json";
    $approved = "$folder/approved-$id.json";
    if ($action === 'approve') {
        $ok = rename($pending, $approved);
    } else {
        $ok = unlink($action === 'reject' ? $pending : $approved);
    }
    if (!$ok) failRequest(404, 'Check the postcard ID and current status.');
    echo "Updated $id" . PHP_EOL;
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $files = cardsIn('approved');
    usort($files, function ($a, $b) { return filemtime($b) <=> filemtime($a); });
    $cards = [];
    foreach ($files as $file) {
        $entry = readCard($file);
        if (!$entry) continue;
        unset($entry['id']);
        $cards[] = $entry;
    }
    echo json_encode(['instant' => true, 'cards' => $cards]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') failRequest(405, 'Unsupported method.');
if (explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') {
    failRequest(415, 'Expected JSON.');
}

$input = json_decode(file_get_contents('php://input', false, null, 0, 4097), true);
function field($key, $limit) {
    global $input;
    $value = $input[$key] ?? '';
    if (!is_string($value) || preg_match('/[\x00-\x08\x0b-\x1f\x7f]/', $value)
        || preg_match_all('/./us', $value) > $limit) {
        failRequest(400, 'Invalid postcard.');
    }
    return trim($value);
}
// An older cached form promised review. Do not publish submissions from it.
if (($input['publish'] ?? false) !== true) failRequest(400, 'Please reload before mailing.');
$note = field('note', 300);
$signature = field('signature', 40);
$photo = field('photo', 180);

// Match the static gallery links, never a file path supplied by the visitor.
preg_match_all('~<a href="(images/[^"]+\.jpg)">~', file_get_contents(__DIR__ . '/cityindex.html'), $matches);
if ($note === '' || !in_array($photo, $matches[1], true)) {
    failRequest(400, 'Choose a gallery photograph and write a note.');
}

$lock = fopen($folder . '/queue.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX)) failRequest(503, 'Queue unavailable.');
$published = cardsIn('approved');
foreach ($published as $file) {
    $other = readCard($file);
    if ($other && $other['photo'] === $photo && $other['note'] === $note && $other['signature'] === $signature) {
        echo json_encode(['published' => true]);
        exit;
    }
}
if (count($published) >= 1000) failRequest(429, 'Postbox full.');
$id = bin2hex(random_bytes(8));
$content = json_encode(compact('id', 'photo', 'note', 'signature'));
$temp = $folder . '/' . $id . '.tmp';
if (file_put_contents($temp, $content) !== strlen($content) ||
    !rename($temp, "$folder/approved-$id.json")) {
    failRequest(503, 'Could not save postcard.');
}
http_response_code(201);
echo json_encode(['published' => true]);