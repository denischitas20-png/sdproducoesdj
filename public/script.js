function splitText(element) {
  element.setAttribute("aria-label", element.innerText.trim().replace(/\s+/g, " "));
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let node = walker.nextNode();
  while (node) {
    if (node.textContent.trim()) textNodes.push(node);
    node = walker.nextNode();
  }

  textNodes.forEach((textNode) => {
    const fragment = document.createDocumentFragment();
    Array.from(textNode.textContent).forEach((character, index) => {
      if (character === " ") {
        fragment.appendChild(document.createTextNode(" "));
        return;
      }

      const letter = document.createElement("span");
      letter.className = "split-letter";
      letter.style.transitionDelay = `${Math.min(index * 10, 180)}ms`;
      letter.textContent = character;
      fragment.appendChild(letter);
    });
    textNode.replaceWith(fragment);
  });
}

const animatedHeadings = [...document.querySelectorAll(".home-page h1, .home-page h2")];
animatedHeadings.forEach((heading) => {
  heading.classList.add(heading.closest(".about, .contact") ? "letters-rise" : "letters-fall");
  splitText(heading);
});
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (reducedMotion.matches || !("IntersectionObserver" in window)) {
  animatedHeadings.forEach((heading) => heading.classList.add("is-visible"));
} else {
  const headingObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("is-visible", entry.isIntersecting);
    });
  }, { threshold: .12 });
  animatedHeadings.forEach((heading) => headingObserver.observe(heading));
}

const sectionLinks = [...document.querySelectorAll(".home-nav-button[href^='#']")];
const sections = sectionLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const scrollProgress = document.querySelector("#scrollProgress");

function updatePageNavigation() {
  const marker = window.innerHeight * 0.38;
  let activeSection = sections[0];
  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= marker) activeSection = section;
  });

  sectionLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${activeSection.id}`;
    link.classList.toggle("is-active", isActive);
    if (isActive) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
  scrollProgress.style.transform = `scaleX(${progress})`;
}

window.addEventListener("scroll", updatePageNavigation, { passive: true });
window.addEventListener("resize", updatePageNavigation);
updatePageNavigation();

const contactForm = document.querySelector("#contactForm");
if (contactForm) {
  const contactFormNote = document.querySelector("#contactFormNote");
  const contactSubmitButton = contactForm.querySelector('button[type="submit"]');
  const contactEmailFallback = document.querySelector("#contactEmailFallback");
  const prepareEmailFallback = (formData) => {
    const phone = formData.get("phone");
    const details = [
      `Nome: ${formData.get("name")}`,
      `E-mail: ${formData.get("email")}`,
      phone ? `Telemóvel: ${phone}` : "",
      "",
      `Detalhes do evento: ${formData.get("message")}`
    ].filter((line) => line !== "").join("\n");
    const query = new URLSearchParams({
      subject: `Pedido de evento - ${formData.get("name")}`,
      body: details
    });
    contactEmailFallback.href = `mailto:starafonsorp@gmail.com?${query}`;
    contactEmailFallback.hidden = false;
  };
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!contactForm.checkValidity()) {
      const invalidField = [...contactForm.elements].find((field) => field.willValidate && !field.disabled && !field.checkValidity());
      if (invalidField) {
        window.siteNotify(`Revê o campo «${invalidField.labels[0]?.textContent.trim() || invalidField.placeholder || "obrigatório"}».`, { type: "warning" });
        invalidField.focus({ preventScroll: true });
      }
      return;
    }
    const formData = new FormData(contactForm);
    contactEmailFallback.hidden = true;
    const config = window.DJ_LIVE_CONFIG || {};
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      contactFormNote.textContent = "O envio automático não está configurado neste site.";
      contactFormNote.classList.add("is-error");
      window.siteNotify(contactFormNote.textContent, { type: "error" });
      prepareEmailFallback(formData);
      return;
    }

    contactSubmitButton.disabled = true;
    contactFormNote.classList.remove("is-error", "is-success");
    contactFormNote.textContent = "A enviar a tua mensagem…";
    try {
      const response = await fetch(`${config.supabaseUrl}/functions/v1/contact-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: config.supabaseAnonKey
        },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          message: formData.get("message"),
          website: formData.get("website")
        })
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          result.error
          || result.message
          || `O serviço de e-mail respondeu com o erro ${response.status}.`
        );
      }
      contactForm.reset();
      contactFormNote.textContent = "Mensagem enviada! Obrigado por entrares em contacto.";
      contactFormNote.classList.add("is-success");
      window.siteNotify(contactFormNote.textContent, { type: "success" });
    } catch (error) {
      contactFormNote.textContent = error instanceof Error
        ? `O envio automático falhou: ${error.message}`
        : "O envio automático falhou. Verifica a ligação e tenta novamente.";
      contactFormNote.classList.add("is-error");
      window.siteNotify(contactFormNote.textContent, { type: "error" });
      prepareEmailFallback(formData);
    } finally {
      contactSubmitButton.disabled = false;
    }
  });
}

const requestedView = new URLSearchParams(window.location.search).get("view");
const requestedSection = document.getElementById(requestedView);
if (requestedSection) {
  requestAnimationFrame(() => requestedSection.scrollIntoView({ block: "start" }));
}
