const config = window.DJ_LIVE_CONFIG || {};
const statusMessage = document.querySelector("#adminLoginStatus");
const loginForm = document.querySelector("#adminLoginForm");
const recoveryForm = document.querySelector("#passwordRecoveryForm");
const usernameInput = document.querySelector("#adminUsername");
const passwordInput = document.querySelector("#adminPassword");
const loginButton = document.querySelector("#adminLoginButton");
const googleLoginButton = document.querySelector("#adminGoogleLogin");
const newPasswordInput = document.querySelector("#newPassword");
const confirmPasswordInput = document.querySelector("#confirmPassword");
const savePasswordButton = document.querySelector("#savePasswordButton");
const sessionActions = document.querySelector("#adminSessionActions");
const signOutButton = document.querySelector("#adminSignOut");
const hashParams = new URLSearchParams(window.location.hash.slice(1));
const queryParams = new URLSearchParams(window.location.search);
let isPasswordRecovery = hashParams.get("type") === "recovery"
  || queryParams.get("type") === "recovery"
  || queryParams.has("code");

let client = null;

document.querySelectorAll("[data-password-toggle]").forEach((toggle) => {
  const input = document.getElementById(toggle.dataset.passwordToggle);
  if (!input) return;

  toggle.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") event.preventDefault();
  });

  toggle.addEventListener("click", () => {
    const showPassword = input.type === "password";
    input.type = showPassword ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(showPassword));
    toggle.setAttribute("aria-label", `${showPassword ? "Ocultar" : "Mostrar"} palavra-passe`);
    toggle.classList.toggle("is-visible", showPassword);
  });
});

function setStatus(message, kind) {
  statusMessage.textContent = message;
  statusMessage.hidden = false;
  statusMessage.classList.remove("is-error", "is-success");
  if (kind) statusMessage.classList.add(`is-${kind}`);
  if ((kind === "error" || kind === "success") && window.siteNotify) {
    window.siteNotify(message, { type: kind });
  }
}

async function checkAdminAccess() {
  const { data, error } = await client.rpc("is_dj_admin");
  if (error) throw error;
  return Boolean(data);
}

async function showCurrentSession() {
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  if (!data.session) {
    if (isPasswordRecovery) throw new Error("Este link de recuperação expirou. Pede um link novo.");
    return;
  }

  if (isPasswordRecovery) {
    showPasswordRecovery();
    return;
  }

  if (await checkAdminAccess()) {
    loginForm.hidden = true;
    googleLoginButton.closest(".admin-google-login").hidden = true;
    sessionActions.hidden = false;
    setStatus("Sessão autorizada. Já podes abrir o painel DJ.", "success");
  } else {
    setStatus("A conta atual não tem permissões de DJ. Entra com uma conta autorizada.", "error");
  }
}

function showPasswordRecovery() {
  isPasswordRecovery = true;
  loginForm.hidden = true;
  googleLoginButton.closest(".admin-google-login").hidden = true;
  recoveryForm.hidden = false;
  sessionActions.hidden = true;
  setStatus("Define uma nova palavra-passe para a conta DJ.", "success");
}

async function saveNewPassword(event) {
  event.preventDefault();
  savePasswordButton.disabled = true;
  setStatus("A guardar a nova palavra-passe…");

  try {
    if (newPasswordInput.value !== confirmPasswordInput.value) {
      throw new Error("As palavras-passe não coincidem.");
    }

    const { error } = await client.auth.updateUser({ password: newPasswordInput.value });
    if (error) throw error;

    newPasswordInput.value = "";
    confirmPasswordInput.value = "";
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) throw signOutError;

    recoveryForm.hidden = true;
    loginForm.hidden = false;
    googleLoginButton.closest(".admin-google-login").hidden = false;
    setStatus("Palavra-passe alterada. Agora entra com o utilizador DJ e a nova palavra-passe.", "success");
    window.history.replaceState(null, "", window.location.pathname);
  } catch (error) {
    setStatus(`Não foi possível alterar a palavra-passe: ${error.message || String(error)}`, "error");
  } finally {
    savePasswordButton.disabled = false;
  }
}

async function signInAsDj(event) {
  event.preventDefault();
  loginButton.disabled = true;
  setStatus("A validar os dados de acesso…");

  try {
    const { data: email, error: lookupError } = await client.rpc("dj_login_email", {
      p_username: usernameInput.value.trim()
    });
    if (lookupError) throw lookupError;
    if (!email) throw new Error("Utilizador DJ não autorizado. Confirma o nome de utilizador registado.");

    const { data, error } = await client.auth.signInWithPassword({
      email,
      password: passwordInput.value
    });
    if (error) throw error;
    if (!data.session) throw new Error("Não foi iniciada uma sessão para esta conta.");

    if (!await checkAdminAccess()) {
      const { error: signOutError } = await client.auth.signOut();
      if (signOutError) throw signOutError;
      throw new Error("Esta conta não tem permissões administrativas.");
    }

    passwordInput.value = "";
    loginForm.hidden = true;
    sessionActions.hidden = false;
    setStatus("Sessão iniciada. A abrir o painel DJ…", "success");
    window.location.assign("live.html#painel");
  } catch (error) {
    setStatus(`Não foi possível entrar: ${error.message || String(error)}`, "error");
  } finally {
    loginButton.disabled = false;
  }
}

async function signInWithGoogle() {
  googleLoginButton.disabled = true;
  try {
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${window.location.pathname}` }
    });
    if (error) throw error;
  } catch (error) {
    setStatus(`Não foi possível iniciar sessão com Google: ${error.message || String(error)}`, "error");
    googleLoginButton.disabled = false;
  }
}

async function signOut() {
  signOutButton.disabled = true;
  try {
    const { error } = await client.auth.signOut();
    if (error) throw error;
    sessionActions.hidden = true;
    loginForm.hidden = false;
    googleLoginButton.closest(".admin-google-login").hidden = false;
    setStatus("Sessão terminada.");
  } catch (error) {
    setStatus(`Não foi possível terminar a sessão: ${error.message || String(error)}`, "error");
  } finally {
    signOutButton.disabled = false;
  }
}

loginForm.addEventListener("submit", (event) => {
  signInAsDj(event).catch((error) => setStatus(`Falha ao iniciar sessão: ${error.message || String(error)}`, "error"));
});
recoveryForm.addEventListener("submit", (event) => {
  saveNewPassword(event).catch((error) => setStatus(`Falha ao guardar a palavra-passe: ${error.message || String(error)}`, "error"));
});
googleLoginButton.addEventListener("click", () => {
  signInWithGoogle().catch((error) => setStatus(`Falha ao iniciar sessão com Google: ${error.message || String(error)}`, "error"));
});
signOutButton.addEventListener("click", () => {
  signOut().catch((error) => setStatus(`Falha ao sair: ${error.message || String(error)}`, "error"));
});

async function initializeAdminLogin() {
  const url = config.supabaseUrl || "";
  const key = config.supabaseAnonKey || "";
  if (!window.supabase || !url.startsWith("https://") || key.length < 20 || key.includes("YOUR_")) {
    setStatus("A configuração de autenticação está incompleta. Contacta quem administra o site.", "error");
    loginButton.disabled = true;
    googleLoginButton.disabled = true;
    return;
  }

  client = window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") showPasswordRecovery();
  });

  try {
    await showCurrentSession();
  } catch (error) {
    setStatus(`Falha ao verificar a conta: ${error.message || String(error)}`, "error");
  }
}

initializeAdminLogin().catch((error) => {
  setStatus(`Falha ao iniciar a área Admin: ${error.message || String(error)}`, "error");
});
