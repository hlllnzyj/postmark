<?php
// Loaded by correspondence.php after the shared origin and storage checks.
if (!isset($folder, $cli)) { http_response_code(404); exit; }

function letterId($id) {
    if (!is_string($id) || !preg_match('/^[a-f0-9]{24}$/D', $id)) {
        failRequest(400, 'Invalid postcard ID.');
    }
    return $id;
}

if ($cli) {
    if ($argv[1] === 'letters') {
        foreach (cardsIn('letter') as $file) echo json_encode(readCard($file)) . PHP_EOL;
    } else {
        $id = letterId($argv[2] ?? '');
        $base = "$folder/letter-$id";
        if (!is_file("$base.json") || !unlink("$base.json")) failRequest(404, 'Card not found.');
        unlink("$base.jpg");
        echo "Removed $id" . PHP_EOL;
    }
    exit;
}

$uploads = function_exists('imagecreatefromstring') && function_exists('imagejpeg');
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['image'])) {
        $id = letterId($_GET['image']);
        $base = "$folder/letter-$id";
        if (!is_file("$base.json") || !is_file("$base.jpg")) failRequest(404, 'Photo unavailable.');
        header('Content-Type: image/jpeg');
        readfile("$base.jpg");
        exit;
    }
    $entries = [];
    foreach (cardsIn('letter') as $file) {
        $card = readCard($file);
        if (!isset($card['id'], $card['created'])) continue;
        $public = ['id', 'place', 'date', 'note', 'signature', 'created'];
        $entries[] = array_intersect_key($card, array_flip($public));
    }
    usort($entries, function ($a, $b) { return $b['created'] <=> $a['created']; });
    echo json_encode(['letters' => $entries, 'uploads' => $uploads]);
    exit;
}

if (!$uploads) failRequest(503, 'Photo uploads are unavailable.');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') failRequest(405, 'Unsupported method.');
if (explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') {
    failRequest(415, 'Expected a postcard.');
}

$raw = file_get_contents('php://input', false, null, 0, 2097153);
if (strlen($raw) > 2097152) failRequest(413, 'Please try a smaller photo.');
$input = json_decode($raw, true);
unset($raw);
if (($input['publish'] ?? false) !== true) failRequest(400, 'Confirm publication first.');
$place = field('place', 24);
$date = field('date', 10);
$note = field('note', 300);
$signature = field('signature', 40);
if ($place === '' || $signature === '' || $note === '' ||
    !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date) ||
    !checkdate((int)substr($date, 5, 2), (int)substr($date, 8), (int)substr($date, 0, 4))) {
    failRequest(400, 'Check the place, date, message and signature.');
}

// Accept only the reduced JPEG and re-encode it. Never store the original upload.
$prefix = 'data:image/jpeg;base64,';
$value = $input['photo'] ?? '';
if (!is_string($value) || strpos($value, $prefix) !== 0) failRequest(400, 'Choose a photo.');
$bytes = base64_decode(substr($value, strlen($prefix)), true);
$size = $bytes ? @getimagesizefromstring($bytes) : false;
if (!$size || $size[2] !== IMAGETYPE_JPEG || max($size[0], $size[1]) > 1200) {
    failRequest(400, 'Invalid photo. Please choose a different image.');
}
$photo = @imagecreatefromstring($bytes);
if (!$photo) failRequest(400, 'The photo could not be read.');
ob_start();
imagejpeg($photo, null, 85);
$jpeg = ob_get_clean();
if (!$jpeg) failRequest(500, 'The photo could not be prepared.');

$lock = fopen("$folder/letters.lock", 'c');
if (!$lock || !flock($lock, LOCK_EX)) failRequest(503, 'The mailbox is busy.');
$files = cardsIn('letter');
if (count($files) >= 200) failRequest(429, 'The mailbox is full.');
// Short-lived rate limit for public uploads.
$now = time();
$ratesFile = "$folder/limits.json";
$rates = is_file($ratesFile) ? readCard($ratesFile) : [];
$rates = array_filter($rates, function ($expiry) use ($now) { return $expiry > $now; });
$sender = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'local');
if (isset($rates[$sender])) failRequest(429, 'Please wait a minute before mailing another postcard.');
$rates[$sender] = $now + 60;

$id = bin2hex(random_bytes(12));
$created = $now;
$card = compact('id', 'place', 'date', 'note', 'signature', 'created');
$metadata = json_encode($card);
$base = "$folder/letter-$id";
if (file_put_contents($ratesFile, json_encode($rates)) === false ||
    file_put_contents("$base.jpg", $jpeg) !== strlen($jpeg) ||
    file_put_contents("$base.tmp", $metadata) !== strlen($metadata) ||
    !rename("$base.tmp", "$base.json")) {
    @unlink("$base.jpg");
    @unlink("$base.tmp");
    failRequest(503, 'Could not save the postcard.');
}
flock($lock, LOCK_UN);

http_response_code(201);
echo json_encode(['id' => $id]);