// Fade each part of the page once, including the opening view.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const duration = 700;
const nextStart = new Map();

function reveal(entries, observer) {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const item = entry.target;
    observer.unobserve(item);
    if (reducedMotion.matches || item.matches(":focus-within")) continue;

    const isCity = item.matches("article, .chapter, .chapter-links a");
    let delay = 0;
    if (isCity && !item.matches(":target")) {
      // Each group of cities has its own sequence.
      const group = item.parentElement;
      const now = performance.now();
      delay = Math.max(0, (nextStart.get(group) || 0) - now);
      nextStart.set(group, now + delay + duration);
    }

    const frames = isCity
      ? [{ opacity: 0, transform: "translateY(10px) scale(.98)" },
         { opacity: 1, transform: "none" }]
      : [{ opacity: 0 }, { opacity: 1 }];
    const animation = item.animate(frames, { duration, delay, easing: "ease-out", fill: "backwards" });
    item.addEventListener("focusin", () => animation.cancel(), { once: true });
  }
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(reveal);
  const sections = document.querySelectorAll(
    "header, .print, #letter, #cities .line, article, .page-title, .chapter-links a, .chapter, .stationery figure, #correspondence, .letters, footer"
  );
  sections.forEach(section => observer.observe(section));
}
