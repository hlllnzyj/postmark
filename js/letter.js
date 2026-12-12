const form = document.querySelector("#letter-form");
const upload = document.querySelector("#upload");
const localPhoto = document.querySelector("#local-photo");
const statusLine = document.querySelector("#letter-status");
const preview = document.querySelector("#letter-preview");
const actions = document.querySelector("#letter-actions");
let imageData;

function today() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}
form.elements.date.value = today();
form.hidden = false;

// Create a smaller JPEG for the web without changing the visitor's file.
upload.addEventListener("change", async () => {
  const file = upload.files[0];
  imageData = null;
  localPhoto.hidden = true;
  if (!file) return;
  statusLine.textContent = "Preparing your photograph…";
  try {
    if (file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error();
    }
    const image = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "#f5f0e8";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    if (upload.files[0] !== file) return;
    imageData = canvas.toDataURL("image/jpeg", .82);
    localPhoto.src = imageData;
    localPhoto.hidden = false;
    statusLine.textContent = "";
  } catch {
    if (upload.files[0] !== file) return;
    upload.value = "";
    statusLine.textContent = "Please choose a readable JPEG, PNG or WebP photo up to 10 MB.";
  }
});

function createCard(entry, source) {
  const card = document.querySelector("#visitor-card").content.firstElementChild.cloneNode(true);
  const date = new Date(entry.date + "T12:00:00");
  const stampDate = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  card.querySelectorAll("img").forEach(img => img.src = source);
  card.querySelector("img").alt = "Postcard from " + entry.place;
  card.querySelector(".seal span").textContent = entry.place;
  card.querySelector(".year").textContent = stampDate;
  card.querySelector(".label").textContent = entry.place + " / " + stampDate;
  card.querySelector("blockquote").textContent = entry.note;
  card.querySelector(".signed").textContent = "— " + entry.signature;
  return card;
}


form.addEventListener("submit", event => {
  event.preventDefault();
  if (!imageData) {
    statusLine.textContent = "Wait for your photograph to appear before previewing.";
    return;
  }
  const draft = {};
  for (const key of ["place", "date", "note", "signature"]) {
    draft[key] = form.elements[key].value.trim();
    if (!draft[key]) {
      statusLine.textContent = "Please complete the postmark, message and signature.";
      form.elements[key].focus();
      return;
    }
  }
  form.hidden = true;
  preview.replaceChildren(createCard(draft, imageData));
  preview.querySelector("blockquote").tabIndex = 0;
  actions.hidden = false;
  statusLine.textContent = "Private preview";
  preview.focus();
  prepareDownload(draft, imageData);
});

function editLetter(clear) {
  clearDownload();
  preview.replaceChildren();
  actions.hidden = true;
  form.hidden = false;
  statusLine.textContent = "";
  if (clear) {
    form.reset();
    imageData = null;
    localPhoto.hidden = true;
    localPhoto.removeAttribute("src");
    form.elements.date.value = today();
  }
}
document.querySelector("#edit-letter").onclick = () => {
  editLetter(false);
  form.elements.note.focus();
};
document.querySelector("#delete-letter").onclick = () => {
  editLetter(true);
  upload.focus();
};
