document.querySelectorAll(".site-menu-toggle").forEach((toggle) => {
  const nav = document.getElementById(toggle.getAttribute("aria-controls"));
  const header = toggle.closest(".header");
  if (!nav || !header) return;

  const setOpen = (isOpen) => {
    nav.classList.toggle("is-open", isOpen);
    header.classList.toggle("is-menu-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Fechar navegação" : "Abrir navegação");
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });
  nav.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !header.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });
  const desktopNav = window.matchMedia("(min-width: 1101px)");
  const closeMenuOnDesktop = (event) => {
    if (event.matches) setOpen(false);
  };
  if (desktopNav.addEventListener) desktopNav.addEventListener("change", closeMenuOnDesktop);
  else desktopNav.addListener(closeMenuOnDesktop);
});
