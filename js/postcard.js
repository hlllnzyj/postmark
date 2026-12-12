const galleryMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let lastRoute = -1;
const routes = [
  ["translate(-4%, 5%) rotate(-6deg)", "translate(85vw, -65vh) rotate(25deg)"],
  ["translate(5%, 3%) rotate(8deg)", "translate(-85vw, -45vh) rotate(-35deg)"],
  ["translateY(8%) rotate(3deg)", "translateY(-100vh) rotate(-12deg)"],
  ["translate(-3%, -4%) rotate(-8deg)", "translate(90vw, 25vh) rotate(40deg)"]
];


// Both the gallery and the visitor preview use the same postal animation.
async function animatePostcard(card, postmark) {
  if (galleryMotion.matches) return;
  // Choose a different flight from the previous one.
  const choices = routes.map((route, index) => index).filter(index => index !== lastRoute);
  lastRoute = choices[Math.floor(Math.random() * choices.length)];
  const [pullBack, flyAway] = routes[lastRoute];

  const stamp = postmark.animate([
    { transform: "rotate(-8deg) scale(1.18)", opacity: 0 },
    { transform: "rotate(-15deg) scale(.93)", opacity: 1, offset: .55 },
    { transform: "rotate(-15deg) scale(1.03)", opacity: 1, offset: .75 },
    { transform: "rotate(-15deg)", opacity: 1 }
  ], { duration: 400, fill: "forwards" });
  await stamp.finished;

  const flight = card.animate([
    { transform: "none", opacity: 1 },
    { transform: pullBack + " scale(.93)", opacity: 1, offset: .32 },
    { transform: flyAway + " scale(.22)", opacity: 0 }
  ], { duration: 730, easing: "ease-in", fill: "forwards" });
  await flight.finished;
  stamp.cancel();
  flight.cancel();
}


// GitHub Pages uses the i6 endpoint. On i6 and local PHP servers use a relative URL.
let postboxURL = "correspondence.php";

async function configurePostbox() {
  const response = await fetch("postbox.json", { cache: "no-store" });
  if (!response.ok) throw new Error("Missing Postbox configuration");
  const config = await response.json();
  if (location.origin === config.githubPagesOrigin) {
    const endpoint = new URL(config.i6Endpoint);
    if (endpoint.protocol !== "https:" && endpoint.hostname !== "127.0.0.1") {
      throw new Error("The Postbox requires HTTPS");
    }
    postboxURL = endpoint.href;
  } else if (location.hostname.endsWith(".github.io")) {
    throw new Error("GitHub Pages origin is not configured");
  }
}
