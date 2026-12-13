const pointerSpotlight = document.querySelector(".pointer-spotlight");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (pointerSpotlight && finePointer.matches && !prefersReducedMotion.matches) {
  const spotlightSize = 460;
  let frameRequested = false;
  let pointerX = -spotlightSize;
  let pointerY = -spotlightSize;

  window.addEventListener("pointermove", (event) => {
    pointerX = event.clientX - spotlightSize / 2;
    pointerY = event.clientY - spotlightSize / 2;
    if (frameRequested) return;

    frameRequested = true;
    window.requestAnimationFrame(() => {
      pointerSpotlight.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
      pointerSpotlight.classList.add("is-active");
      frameRequested = false;
    });
  }, { passive: true });

  window.addEventListener("pointerleave", () => pointerSpotlight.classList.remove("is-active"));
}

const revealElements = document.querySelectorAll(
  ".home-page .about, .home-page .shows, .home-page .music, .home-page .contact, .home-page .show, .home-page .music-card, .live-page .live-grid > :not([hidden]), .live-page .profile-card, .live-page .admin-card, .live-page .admin-login-card"
);

if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
  revealElements.forEach((element) => element.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("is-visible", entry.isIntersecting);
    });
  }, { threshold: .12, rootMargin: "0px 0px -35px 0px" });

  revealElements.forEach((element) => {
    element.classList.add("reveal");
    revealObserver.observe(element);
  });
}
