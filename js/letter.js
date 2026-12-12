const form = document.querySelector("#letter-form");
const upload = document.querySelector("#upload");
const localPhoto = document.querySelector("#local-photo");
const statusLine = document.querySelector("#letter-status");
const mailbox = document.querySelector("#mailbox");
const mailboxStatus = document.querySelector("#mailbox-status");
const preview = document.querySelector("#letter-preview");
const actions = document.querySelector("#letter-actions");
const mail = document.querySelector("#mail-letter");
let endpoint;
let draft;
let imageData;
let online = false;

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

async function loadLetters() {
  mailboxStatus.textContent = "Private preview only. Open the hosted site to mail and read postcards.";
  if (location.protocol === "file:") return;
  try {
    await configurePostbox();
    endpoint = new URL(postboxURL, document.baseURI).href + "?letters=1";
    const result = await fetch(endpoint, { cache: "no-store", credentials: "omit" });
    if (!result.ok) throw new Error();
    const data = await result.json();
    for (const entry of data.letters) {
      mailbox.append(createCard(entry, endpoint + "&image=" + encodeURIComponent(entry.id)));
    }
    online = data.uploads === true;
    mail.disabled = !online;
    mailboxStatus.textContent = online
      ? (mailbox.children.length ? "" : "The first postcard is yet to arrive.")
      : "Photo uploads are unavailable. You can still preview a postcard.";
  } catch {
    mailboxStatus.textContent = "The mailbox is offline. You can still preview a postcard.";
  }
}
loadLetters();

form.addEventListener("submit", event => {
  event.preventDefault();
  if (!imageData) {
    statusLine.textContent = "Wait for your photograph to appear before previewing.";
    return;
  }
  draft = {};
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
  statusLine.textContent = online ? "Private preview" : "Private preview only. Mailing is unavailable.";
  preview.focus();
  prepareDownload(draft, imageData);
});

function editLetter(clear) {
  clearDownload();
  draft = null;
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

mail.onclick = async () => {
  if (!draft || !online || mail.disabled) return;
  const buttons = actions.querySelectorAll("button");
  buttons.forEach(button => button.disabled = true);
  statusLine.textContent = "Mailing your postcard…";
  let result;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...draft, photo: imageData, publish: true })
    });
    result = await response.json();
    if (!response.ok || !result.id) throw new Error();
  } catch {
    buttons.forEach(button => button.disabled = false);
    statusLine.textContent = result?.error || "Couldn’t confirm publication. Your draft is still here.";
    return;
  }

  const card = preview.firstElementChild;
  await animatePostcard(card, card.querySelector(".seal")).catch(() => {});
  card.querySelector("blockquote").removeAttribute("tabindex");
  mailbox.prepend(card);
  mailboxStatus.textContent = "Your postcard is public.";
  editLetter(true);
  buttons.forEach(button => button.disabled = false);
  document.querySelector("#mailbox-title").focus();
};
