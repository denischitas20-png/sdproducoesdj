(() => {
  const toastStack = document.createElement("div");
  toastStack.className = "site-notification-stack";
  toastStack.setAttribute("aria-label", "Notificações do site");
  toastStack.setAttribute("aria-live", "polite");
  toastStack.setAttribute("aria-relevant", "additions");

  const backdrop = document.createElement("div");
  backdrop.className = "site-dialog-backdrop";
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <section class="site-dialog" role="dialog" aria-modal="true" aria-labelledby="siteDialogTitle" aria-describedby="siteDialogMessage">
      <span class="site-dialog-kicker">DJ DARIO × SLASH</span>
      <h2 id="siteDialogTitle"></h2>
      <p id="siteDialogMessage"></p>
      <input class="site-dialog-input" id="siteDialogInput" type="text" autocomplete="off" hidden>
      <div class="site-dialog-actions">
        <button class="site-dialog-cancel" type="button">Cancelar</button>
        <button class="site-dialog-confirm" type="button">Confirmar</button>
      </div>
    </section>`;

  document.body.append(toastStack, backdrop);

  const dialog = backdrop.querySelector(".site-dialog");
  const dialogTitle = backdrop.querySelector("#siteDialogTitle");
  const dialogMessage = backdrop.querySelector("#siteDialogMessage");
  const dialogInput = backdrop.querySelector("#siteDialogInput");
  const cancelButton = backdrop.querySelector(".site-dialog-cancel");
  const confirmButton = backdrop.querySelector(".site-dialog-confirm");
  const modalQueue = [];
  let activeModal = null;
  let previousFocus = null;

  function getFieldLabel(field) {
    const labels = field.labels ? [...field.labels] : [];
    const label = labels.map((item) => item.textContent.trim()).filter(Boolean).join(" ");
    return label || field.getAttribute("aria-label") || field.placeholder || "este campo";
  }

  function getValidityMessage(field) {
    const label = getFieldLabel(field);
    const validity = field.validity;
    if (validity.valueMissing) {
      return field.type === "file" ? `Selecione um arquivo para «${label}».` : `Preenche o campo «${label}».`;
    }
    if (validity.typeMismatch && field.type === "email") return `Introduz um endereço de e-mail válido em «${label}».`;
    if (validity.typeMismatch && field.type === "url") return `Introduz uma conexão válida em «${label}».`;
    if (validity.tooShort) return `O campo «${label}» deve ter pelo menos ${field.minLength} caracteres.`;
    if (validity.tooLong) return `O campo «${label}» excede o limite de ${field.maxLength} caracteres.`;
    if (validity.rangeUnderflow) return `O valor de «${label}» tem de ser, pelo menos, ${field.min}.`;
    if (validity.rangeOverflow) return `O valor de «${label}» não pode ultrapassar ${field.max}.`;
    if (validity.stepMismatch) return `Revise o valor introduzido em «${label}».`;
    if (validity.patternMismatch) return `Revise o formato do campo «${label}».`;
    return `Revise o campo «${label}».`;
  }

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const invalidField = [...form.elements].find((field) =>
      field.willValidate && !field.disabled && !field.checkValidity()
    );
    if (!invalidField) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.siteNotify(getValidityMessage(invalidField), { type: "warning" });
    invalidField.focus({ preventScroll: true });
    invalidField.scrollIntoView({ behavior: "smooth", block: "center" });
  }, true);

  function notify(message, options = {}) {
    const type = ["success", "error", "warning"].includes(options.type) ? options.type : "info";
    const duration = Number.isFinite(options.duration) ? Math.max(1800, options.duration) : 4600;
    const icons = {
      success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
      error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/></svg>',
      warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3h.01"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>'
    };
    const toast = document.createElement("article");
    toast.className = `site-toast is-${type}`;
    toast.setAttribute("role", type === "error" || type === "warning" ? "alert" : "status");

    const marker = document.createElement("span");
    marker.className = "site-toast-marker";
    marker.setAttribute("aria-hidden", "true");
    marker.innerHTML = icons[type];
    const content = document.createElement("div");
    content.className = "site-toast-content";
    const title = document.createElement("strong");
    title.textContent = {
      success: "Concluído",
      error: "Ocorreu um problema",
      warning: "Verifica os dados",
      info: "Informação"
    }[type];
    const description = document.createElement("p");
    description.textContent = String(message);
    const close = document.createElement("button");
    close.className = "site-toast-close";
    close.type = "button";
    close.setAttribute("aria-label", "Fechar notificação");
    close.textContent = "×";
    const progress = document.createElement("span");
    progress.className = "site-toast-progress";
    progress.style.animationDuration = `${duration}ms`;
    content.append(title, description);
    toast.append(marker, content, close, progress);
    toastStack.append(toast);

    const remove = () => {
      window.clearTimeout(timer);
      toast.classList.add("is-leaving");
      window.setTimeout(() => toast.remove(), 220);
    };
    const timer = window.setTimeout(remove, duration);
    close.addEventListener("click", remove, { once: true });
    while (toastStack.children.length > 4) toastStack.firstElementChild.remove();
  }

  function showNextModal() {
    if (activeModal || !modalQueue.length) return;
    activeModal = modalQueue.shift();
    previousFocus = document.activeElement;
    dialogTitle.textContent = activeModal.title;
    dialogMessage.textContent = activeModal.message;
    dialogInput.hidden = activeModal.mode !== "prompt";
    dialogInput.value = activeModal.value || "";
    dialogInput.setAttribute("aria-label", activeModal.inputLabel || "Novo valor");
    cancelButton.textContent = activeModal.cancelText;
    confirmButton.textContent = activeModal.confirmText;
    confirmButton.classList.toggle("is-danger", activeModal.danger);
    backdrop.hidden = false;
    document.body.classList.add("site-dialog-open");
    window.requestAnimationFrame(() => {
      (activeModal.mode === "prompt" ? dialogInput : cancelButton).focus();
    });
  }

  function closeModal(result) {
    if (!activeModal) return;
    const completed = activeModal;
    activeModal = null;
    backdrop.hidden = true;
    document.body.classList.remove("site-dialog-open");
    completed.resolve(result);
    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    previousFocus = null;
    window.setTimeout(showNextModal, 0);
  }

  function openModal(options) {
    return new Promise((resolve) => {
      modalQueue.push({ ...options, resolve });
      showNextModal();
    });
  }

  cancelButton.addEventListener("click", () => closeModal(activeModal && activeModal.mode === "prompt" ? null : false));
  confirmButton.addEventListener("click", () => {
    if (!activeModal) return;
    closeModal(activeModal.mode === "prompt" ? dialogInput.value : true);
  });
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeModal(activeModal && activeModal.mode === "prompt" ? null : false);
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal(activeModal && activeModal.mode === "prompt" ? null : false);
      return;
    }
    if (event.key === "Enter" && activeModal && activeModal.mode === "prompt") {
      event.preventDefault();
      confirmButton.click();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...dialog.querySelectorAll("button:not(:disabled), input:not([hidden])")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.siteNotify = notify;
  window.siteConfirm = (message, options = {}) => openModal({
    mode: "confirm",
    title: options.title || "Confirmar ação",
    message: String(message),
    confirmText: options.confirmText || "Confirmar",
    cancelText: options.cancelText || "Cancelar",
    danger: options.danger === true
  });
  window.sitePrompt = (message, value = "", options = {}) => openModal({
    mode: "prompt",
    title: options.title || "Editar informação",
    message: String(message),
    value: String(value || ""),
    inputLabel: options.inputLabel || "Novo valor",
    confirmText: options.confirmText || "Salvar",
    cancelText: options.cancelText || "Cancelar"
  });
})();
