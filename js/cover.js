const slides = document.querySelectorAll(".print figure");
const toggle = document.querySelector("#toggle");
const next = document.querySelector("#next");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
let current = 0;
let remaining = [];
let timer;

function prepareNext() {
  // Use every remaining photo before refilling the shuffle pool.
  if (!remaining.length) {
    remaining = Array.from(slides.keys()).filter(index => index !== current);
  }
  const pick = Math.floor(Math.random() * remaining.length);
  const index = remaining.splice(pick, 1)[0];
  slides[index].querySelector("img").loading = "eager";
  return index;
}

let upcoming = prepareNext();

function showNext() {
  if (document.querySelector(".leaving")) return;
  const previous = slides[current];
  current = upcoming;
  const incoming = slides[current];
  upcoming = prepareNext();
  incoming.hidden = false;

  if (motion.matches) {
    previous.hidden = true;
    return;
  }

  // Scroll the two images together while the frame stays still.
  previous.classList.add("leaving");
  previous.setAttribute("aria-hidden", "true");
  const timing = { duration: 650, easing: "ease-in-out" };
  // Switch captions as the incoming image reaches the halfway point.
  previous.querySelector("figcaption").animate(
    { opacity: [1, 0, 0] }, timing
  );
  incoming.querySelector("figcaption").animate(
    { opacity: [0, 0, 1] }, timing
  );
  previous.querySelector("img").animate(
    { transform: ["translateX(0)", "translateX(-100%)"] }, timing
  );
  const slide = incoming.querySelector("img").animate(
    { transform: ["translateX(100%)", "translateX(0)"] }, timing
  );
  slide.onfinish = () => {
    previous.hidden = true;
    previous.classList.remove("leaving");
    previous.removeAttribute("aria-hidden");
  };
}

function setPlaying(play) {
  clearInterval(timer);
  timer = play ? setInterval(showNext, 6000) : null;
  toggle.textContent = play ? "Pause" : "Play";
}

toggle.addEventListener("click", () => setPlaying(!timer));
next.addEventListener("click", () => {
  showNext();
  setPlaying(Boolean(timer));
});
motion.addEventListener("change", () => setPlaying(!motion.matches));
document.querySelector(".controls").hidden = false;
setPlaying(!motion.matches);
