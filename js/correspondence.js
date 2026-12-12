// Build the picker from the gallery so it always uses the same photographs.
const noteForm = document.querySelector("#note-form");
const cityChoice = document.querySelector("#pick-city");
const pictureChoice = document.querySelector("#pick-photo");
const selected = document.querySelector("#selected-photo");
const message = document.querySelector("#note");
const signature = document.querySelector("#signature");
const actions = document.querySelector("#draft-controls");
const publish = document.querySelector("#publish");
const warning = document.querySelector("#mail-warning");
const notice = document.querySelector("#note-status");
const preview = document.querySelector("#preview");
const board = document.querySelector("#board");
const boardStatus = document.querySelector("#board-status");
const pictures = new Map();
let connected = false;
let draft = null;

document.querySelectorAll(".chapter").forEach(chapter => {
  const city = chapter.querySelector("h2").textContent;
  cityChoice.add(new Option(city, chapter.id));
  chapter.querySelectorAll(".gallery img").forEach(image => {
    const path = image.getAttribute("src");
    pictures.set(path, {
      city, id: chapter.id, alt: image.alt,
      season: image.closest(".trip").dataset.season
    });
  });
});

function resetPreview() {
  draft = null;
  preview.replaceChildren();
  notice.textContent = "";
  actions.hidden = true;
  noteForm.hidden = false;
}

function showPicture() {
  selected.src = pictureChoice.value;
  selected.alt = pictures.get(pictureChoice.value).alt;
  resetPreview();
}

function showCity() {
  pictureChoice.replaceChildren();
  pictures.forEach((picture, path) => {
    if (picture.id === cityChoice.value) {
      pictureChoice.add(new Option(picture.season + " — " + picture.alt, path));
    }
  });
  showPicture();
}

function stepPhoto(step) {
  const count = pictureChoice.length;
  pictureChoice.selectedIndex = (pictureChoice.selectedIndex + step + count) % count;
  showPicture();
}

noteForm.addEventListener("input", resetPreview);
cityChoice.addEventListener("change", showCity);
pictureChoice.addEventListener("change", showPicture);
document.querySelector("#previous-photo").onclick = () => stepPhoto(-1);
document.querySelector("#next-photo").onclick = () => stepPhoto(1);
showCity();
noteForm.hidden = false;

// Only use known image paths. Visitor writing is always displayed as text.
function addCard(container, entry) {
  const picture = pictures.get(entry.photo);
  if (!picture) return;
  const card = document.createElement("div");
  card.className = "reader-card";
  const image = new Image();
  image.src = entry.photo;
  image.alt = picture.alt;
  image.loading = "lazy";
  const copy = document.createElement("div");
  const postage = document.querySelector("dialog .postage").cloneNode(true);
  postage.querySelector("img").src = document.getElementById(picture.id).dataset.stamp;
  postage.querySelector(".photo-stamp span").textContent = picture.id;
  const [season, year] = picture.season.split(" ");
  postage.querySelector(".season").textContent = season;
  postage.querySelector(".year").textContent = year;
  postage.querySelector(".seal span").textContent = picture.city;
  const label = document.createElement("p");
  label.className = "label";
  label.textContent = picture.city + " / " + picture.season;
  const text = document.createElement("blockquote");
  text.textContent = entry.note;
  const author = document.createElement("p");
  author.textContent = "— " + (entry.signature || "A fellow traveler");
  copy.append(postage, label, text, author);
  card.append(image, copy);
  container.append(card);
}

function setAvailability(online) {
  connected = online;
  publish.disabled = !online;
  const info = online
    ? "Mailing publishes your note and signature immediately in The Postbox. Leave out personal contact details."
    : "Private preview only. Mailing is unavailable while The Postbox is offline.";
  document.querySelector("#privacy").textContent = info;
  warning.textContent = info;
}

async function loadBoard() {
  setAvailability(false);
  boardStatus.textContent = "Open the published website to read and mail postcards.";
  if (location.protocol === "file:") return;
  try {
    await configurePostbox();
    const response = await fetch(postboxURL, { cache: "no-store", credentials: "omit" });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!Array.isArray(data.cards)) throw new Error();
    data.cards.forEach(entry => addCard(board, entry));
    boardStatus.textContent = board.children.length ? "" : "No postcards yet. Send the first one.";
    setAvailability(data.instant === true);
  } catch {
    boardStatus.textContent = "The Postbox is unavailable. You can still preview a postcard.";
  }
}
loadBoard();

noteForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!message.value.trim()) {
    notice.textContent = "Please write a note first.";
    message.focus();
    return;
  }
  draft = { photo: pictureChoice.value, note: message.value.trim(), signature: signature.value.trim() };
  noteForm.hidden = true;
  notice.textContent = "Private preview";
  addCard(preview, draft);
  preview.querySelector("blockquote").tabIndex = 0;
  actions.hidden = false;
  preview.focus();
});

document.querySelector("#rewrite").onclick = () => {
  resetPreview();
  message.focus();
};

document.querySelector("#discard").onclick = () => {
  message.value = "";
  signature.value = "";
  cityChoice.selectedIndex = 0;
  showCity();
  notice.textContent = "Draft deleted.";
  cityChoice.focus();
};

publish.addEventListener("click", async () => {
  if (!draft || !connected || publish.disabled) return;
  const buttons = actions.querySelectorAll("button");
  buttons.forEach(button => button.disabled = true);
  warning.textContent = "Mailing your postcard…";
  try {
    const response = await fetch(postboxURL, {
      credentials: "omit",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...draft, publish: true })
    });
    if (!response.ok || !(await response.json()).published) throw new Error();
  } catch {
    buttons.forEach(button => button.disabled = false);
    warning.textContent = "Couldn’t confirm publication. Your draft is still here. Mailing makes it public.";
    return;
  }

  const card = preview.firstElementChild;
  await animatePostcard(card, card.querySelector(".seal")).catch(() => {});
  // A retry of a previously mailed draft should not show a second copy.
  const matching = [...board.children].find(other =>
    other.querySelector("img").src === card.querySelector("img").src &&
    other.querySelector("blockquote").textContent === draft.note &&
    other.querySelector("p:last-child").textContent === card.querySelector("p:last-child").textContent
  );
  if (matching) matching.remove();
  card.querySelector("blockquote").removeAttribute("tabindex");
  board.prepend(card);
  boardStatus.textContent = "Your postcard is now public.";
  message.value = "";
  signature.value = "";
  resetPreview();
  buttons.forEach(button => button.disabled = false);
  setAvailability(true);
  boardStatus.tabIndex = -1;
  boardStatus.focus();
  boardStatus.scrollIntoView({ block: "center" });
});
