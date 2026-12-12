// Preview the strip, then settle on its first photograph.
function introducePhotos(strip) {
  strip.scrollTo({ left: 0, behavior: "instant" });
  if (galleryMotion.matches) return;

  const distance = Math.min(strip.scrollWidth - strip.clientWidth, strip.clientWidth);
  strip.classList.add("previewing");
  const start = performance.now();
  function preview(now) {
    const progress = Math.max(0, Math.min(1, (now - start) / 1400));
    strip.scrollLeft = distance * Math.pow(1 - progress, 3);
    if (progress < 1) strip.frame = requestAnimationFrame(preview);
    else stopPreview(strip);
  }
  strip.scrollLeft = distance;
  strip.frame = requestAnimationFrame(preview);

  strip.querySelectorAll("img").forEach((image, index) => {
    image.animate(
      [{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }],
      { duration: 450, delay: Math.min(index, 5) * 65, fill: "backwards", easing: "ease-out" }
    );
  });
}

function stopPreview(strip) {
  cancelAnimationFrame(strip.frame);
  strip.classList.remove("previewing");
}

// Without JavaScript the trip headings and photo links remain available.
document.querySelectorAll(".album").forEach(album => {
  const trips = album.querySelectorAll(".trip");
  const seasons = document.createElement("div");
  seasons.className = "seasons";
  album.querySelector("summary").after(seasons);

  trips.forEach(trip => {
    const heading = trip.querySelector("h4");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = heading.textContent;
    trip.dataset.season = heading.textContent;
    heading.remove();
    button.setAttribute("aria-controls", trip.id);
    button.setAttribute("aria-expanded", "false");
    seasons.append(button);
    trip.hidden = true;

    button.addEventListener("click", () => {
      const opening = trip.hidden;
      trips.forEach(item => {
        stopPreview(item.querySelector(".gallery"));
        item.hidden = true;
      });
      for (const tab of seasons.children) {
        tab.setAttribute("aria-expanded", "false");
      }
      if (opening) {
        trip.hidden = false;
        button.setAttribute("aria-expanded", "true");
        introducePhotos(trip.querySelector(".gallery"));
      }
    });
  });
});

// Move by whole photographs and signal the ends of each strip.
document.querySelectorAll(".gallery").forEach(strip => {
  for (const event of ["pointerdown", "wheel", "focusin"]) {
    strip.addEventListener(event, () => stopPreview(strip));
  }

  function arrow(direction) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "arrow";
    button.textContent = direction < 0 ? "←" : "→";
    button.setAttribute("aria-label", direction < 0 ? "Previous photos" : "Next photos");
    button.addEventListener("click", () => {
      stopPreview(strip);
      const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
      const count = Math.max(1, Math.floor(strip.clientWidth / step));
      strip.scrollBy({ left: direction * step * count });
    });
    return button;
  }

  const back = arrow(-1);
  const forward = arrow(1);
  strip.before(back);
  strip.after(forward);
  strip.classList.add("with-arrows");

  function updateArrows() {
    back.disabled = strip.scrollLeft <= 1;
    forward.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
  }
  strip.addEventListener("scroll", updateArrows);
  new ResizeObserver(updateArrows).observe(strip);
});

// The thumbnail links still open the originals if dialogs are unavailable.
const viewer = document.querySelector("dialog");
const photo = viewer.querySelector("img");
const caption = viewer.querySelector("figcaption");

const seal = caption.querySelector(".seal");

// Keep portrait shots narrower and give landscape photos more space.
function fitPhoto() {
  if (!photo.naturalHeight) return;
  const width = photo.naturalWidth / photo.naturalHeight * 62;
  viewer.style.setProperty("--photo-width", width + "%");
}
photo.addEventListener("load", fitPhoto);

document.querySelectorAll(".gallery a").forEach(link => {
  link.addEventListener("click", event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    photo.src = link.href;
    photo.alt = link.querySelector("img").alt;
    const [season, year] = link.closest(".trip").dataset.season.split(" ");
    seal.querySelector(".season").textContent = season;
    seal.querySelector("span").textContent = link.closest(".chapter").querySelector("h2").textContent;
    seal.querySelector(".year").textContent = year;
    viewer.style.removeProperty("--photo-width");
    fitPhoto();
    const chapter = link.closest(".chapter");
    caption.querySelector(".photo-stamp img").src = chapter.dataset.stamp;
    caption.querySelector(".photo-stamp span").textContent = chapter.id;
    caption.querySelector("p").textContent = link.querySelector("img").dataset.note;
    viewer.showModal();
  });
});

// This is a local dismissal animation. No postcard is sent.
let mailing = false;
async function mailPostcard() {
  if (mailing) return;
  mailing = true;
  try {
    await animatePostcard(viewer, seal);
  } finally {
    viewer.close();
    mailing = false;
  }
}

viewer.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  mailPostcard();
});
viewer.addEventListener("cancel", event => {
  event.preventDefault();
  mailPostcard();
});
viewer.addEventListener("click", event => {
  if (event.target === viewer) mailPostcard();
});
