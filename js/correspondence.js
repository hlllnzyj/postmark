// Build the picker from the gallery so it always uses the same photographs.
const noteForm = document.querySelector("#note-form");
const cityChoice = document.querySelector("#pick-city");
const pictureChoice = document.querySelector("#pick-photo");
const selected = document.querySelector("#selected-photo");
const message = document.querySelector("#note");
const signature = document.querySelector("#signature");
const actions = document.querySelector("#draft-controls");
const notice = document.querySelector("#note-status");
const preview = document.querySelector("#preview");
const pictures = new Map();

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


noteForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!message.value.trim()) {
    notice.textContent = "Please write a note first.";
    message.focus();
    return;
  }
  const draft = { photo: pictureChoice.value, note: message.value.trim(), signature: signature.value.trim() };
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
