// A local PNG includes the entire postcard. No upload is needed to save it.
const downloadLink = document.querySelector("#download-letter");
let downloadVersion = 0;

function clearDownload() {
  downloadVersion++;
  if (downloadLink.href) URL.revokeObjectURL(downloadLink.href);
  downloadLink.removeAttribute("href");
  downloadLink.hidden = true;
}

// Center-crop the photograph just like object-fit: cover in the preview.
function drawCrop(ctx, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const w = width / scale;
  const h = height / scale;
  ctx.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, x, y, width, height);
}

function wrapNote(ctx, text, width) {
  const lines = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    // Long words and writing without spaces must also fit.
    for (const letter of word) {
      if (ctx.measureText(line + letter).width > width) {
        lines.push(line);
        line = "";
      }
      line += letter;
    }
  }
  lines.push(line);
  return lines;
}

function renderPostcard(entry, image) {
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  const red = "#934F47";
  const paper = "#F5F0E8";
  const date = new Date(entry.date + "T12:00:00").toLocaleDateString("en-GB",
    { day: "numeric", month: "short", year: "numeric" });

  ctx.fillStyle = "#E4D8C7";
  ctx.fillRect(0, 0, 1800, 1200);
  ctx.fillStyle = red;
  for (let x = 0; x < 1800; x += 60) ctx.fillRect(x, 0, 36, 10);
  ctx.fillStyle = paper;
  ctx.fillRect(64, 130, 760, 940);
  drawCrop(ctx, image, 84, 150, 720, 900);
  ctx.fillStyle = "#B8A58F";
  ctx.fillRect(880, 90, 2, 1020);
  ctx.fillRect(950, 416, 780, 2);
  ctx.fillRect(950, 986, 780, 2);

  // Pictorial stamp and circular cancellation.
  ctx.fillStyle = paper;
  ctx.fillRect(1520, 76, 202, 246);
  drawCrop(ctx, image, 1534, 90, 174, 188);
  ctx.strokeStyle = red;
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(1520, 76, 202, 246);
  ctx.textAlign = "center";
  ctx.fillStyle = red;
  ctx.font = "20px Arial";
  ctx.fillText("POSTMARK", 1621, 307);
  ctx.save();
  ctx.translate(1410, 204);
  ctx.rotate(-Math.PI / 12);
  for (const radius of [139, 122]) {
    ctx.setLineDash(radius === 139 ? [] : [5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    if (radius === 139) {
      ctx.fillStyle = "rgba(245,240,232,.9)";
      ctx.fill();
    }
    ctx.stroke();
  }
  ctx.fillStyle = red;
  ctx.fillRect(-117, -32, 234, 3);
  ctx.fillRect(-117, 32, 234, 3);
  ctx.font = "22px Arial";
  ctx.fillText("POSTMARK", 0, -56);
  ctx.fillText(date, 0, 77, 174);
  ctx.font = "bold 32px Georgia";
  ctx.fillText(entry.place, 0, 11, 222);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillText(entry.place + "  /  " + date, 950, 390, 775);
  ctx.fillStyle = "#302D2A";
  let lines;
  let size = 48;
  for (; size >= 16; size -= 2) {
    ctx.font = size + "px Georgia, serif";
    lines = wrapNote(ctx, entry.note, 772);
    if (lines.length * size * 1.25 <= 520) break;
  }
  const spacing = size * 1.25;
  const top = 705 - (lines.length - 1) * spacing / 2;
  ctx.textBaseline = "middle";
  lines.forEach((line, index) => ctx.fillText(line, 950, top + index * spacing));
  ctx.textAlign = "right";
  ctx.font = "italic 36px Georgia, serif";
  ctx.fillText("— " + entry.signature, 1725, 1055, 770);
  return canvas;
}

async function prepareDownload(entry, source) {
  clearDownload();
  const version = downloadVersion;
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
    const canvas = renderPostcard(entry, image);
    const file = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (version !== downloadVersion) return;
    if (!file) throw new Error();
    downloadLink.href = URL.createObjectURL(file);
    downloadLink.download = "postmark-" + entry.date + ".png";
    downloadLink.hidden = false;
  } catch {
    if (version === downloadVersion) {
      document.querySelector("#letter-status").textContent = "Couldn’t prepare the PNG. Try previewing again.";
    }
  }
}
