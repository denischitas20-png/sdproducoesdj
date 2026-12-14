const $ = (selector) => document.querySelector(selector);
const config = window.DJ_LIVE_CONFIG || {};
const connectionMessage = $("#connectionMessage");
const chatForm = $("#chatForm");
const chatInput = $("#chatInput");
const chatMessages = $("#chatMessages");
const chatNotice = $("#chatNotice");
const emojiToggle = $("#emojiToggle");
const emojiPanel = $("#emojiPanel");
const liveEmojiPicker = $("#liveEmojiPicker");
const accountName = $("#accountName");
const accountAvatar = $("#accountAvatar");
const googleLogin = $("#googleLogin");
const googleLoginLabel = $("#googleLoginLabel");
const logoutButton = $("#logoutButton");
const profileCard = $("#profileCard");
const profileForm = $("#profileForm");
const profileNotice = $("#profileNotice");
const profilePhotoFile = $("#profilePhotoFile");
const profileAvatarUrl = $("#profileAvatarUrl");
const profileAvatarPreview = $("#profileAvatarPreview");
const adminPanel = $("#painel");
const adminNotice = $("#adminNotice");
const activeDjSelect = $("#activeDjSelect");
const streamFrame = $("#streamFrame");
const streamPlaceholder = $("#streamPlaceholder");
const roomNotice = $("#liveRoomNotice");
const microphoneLevelMeter = $("#microphoneLevelMeter");
const microphoneInputLevel = $("#microphoneInputLevel");
const microphoneVoiceIndicator = $("#microphoneVoiceIndicator");
const microphoneLevelSegments = [...microphoneLevelMeter.querySelectorAll(".microphone-input-bars span")];
const trackLibrary = $("#trackLibrary");
const playlistList = $("#playlistList");
const playlistOwnerSelect = $("#playlistOwnerSelect");
const playlistSearchInput = $("#playlistSearchInput");
const trackSearchInput = $("#trackSearchInput");
const trackOwnerFilter = $("#trackOwnerFilter");
const adminHistory = $("#adminHistory");
const audienceList = $("#audienceList");
const activeBansList = $("#activeBansList");
const djAdminList = $("#djAdminList");
const cueAudioElements = { A: new Audio(), B: new Audio() };
const audioDecks = {
  A: {
    audio: $("#audioA"), select: $("#deckASelect"), title: $("#deckATitle"), volume: $("#volumeA"),
    status: $("#deckAStatus"), time: $("#deckATime"), duration: $("#deckADuration"), seek: $("#deckASeek"),
    waveform: $("#deckAWaveform"), bpm: $("#deckABpm"), pitch: $("#deckAPitch"), track: null,
    hotCues: Array(8).fill(null), loopEnabled: false, loopStart: 0, loopEnd: 0,
    loopInSet: false, loopOutSet: false, padMode: "hotcue", pitchRange: 10, pitchBendTimer: 0, brakeTimer: 0, lastOnAirTrackKey: "",
    eq: { high: $("#deckAEqHigh"), mid: $("#deckAEqMid"), low: $("#deckAEqLow") },
    graphicEq: [], graphicEqPreset: null, graphicEqPresetValues: null,
    filterFrequency: $("#deckAFilterAmount"), filterValue: $("#deckAFilterValue"),
    filterEnabled: false, filterType: "lowpass", eqPreset: null, eqPresetValues: null
  },
  B: {
    audio: $("#audioB"), select: $("#deckBSelect"), title: $("#deckBTitle"), volume: $("#volumeB"),
    status: $("#deckBStatus"), time: $("#deckBTime"), duration: $("#deckBDuration"), seek: $("#deckBSeek"),
    waveform: $("#deckBWaveform"), bpm: $("#deckBBpm"), pitch: $("#deckBPitch"), track: null,
    hotCues: Array(8).fill(null), loopEnabled: false, loopStart: 0, loopEnd: 0,
    loopInSet: false, loopOutSet: false, padMode: "hotcue", pitchRange: 10, pitchBendTimer: 0, brakeTimer: 0, lastOnAirTrackKey: "",
    eq: { high: $("#deckBEqHigh"), mid: $("#deckBEqMid"), low: $("#deckBEqLow") },
    graphicEq: [], graphicEqPreset: null, graphicEqPresetValues: null,
    filterFrequency: $("#deckBFilterAmount"), filterValue: $("#deckBFilterValue"),
    filterEnabled: false, filterType: "lowpass", eqPreset: null, eqPresetValues: null
  }
};
const activeDjStorageKey = "dj-live-active-persona";
const storedDjPersona = localStorage.getItem(activeDjStorageKey);
if (storedDjPersona === "DJ Dario" || storedDjPersona === "DJ Slash") activeDjSelect.value = storedDjPersona;
const guestPresenceStorageKey = "dj-live-guest-presence";
let guestPresenceKey = localStorage.getItem(guestPresenceStorageKey);
if (!guestPresenceKey) {
  guestPresenceKey = `guest-${window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
  localStorage.setItem(guestPresenceStorageKey, guestPresenceKey);
}
let client = null;
let currentUser = null;
let currentProfile = null;
let isUserBanned = false;
let profilePreviewObjectUrl = "";
let isAdmin = false;
let tracks = [];
let playlist = [];
let playlistEntries = [];
let selectedPlaylistView = localStorage.getItem("dj-live-playlist-view") === "other" ? "other" : "mine";
let selectedPlaylistOwnerId = "";
let activeHostPlaylistOwnerId = "";
let autoDj = false;
let currentDeck = "A";
let liveDjName = activeDjSelect.value || "DJ Dario";
let currentQueueIndex = 0;
let fadeFrame = 0;
let liveRoomChannel = null;
let profileChangesChannel = null;
let roomChannelReady = false;
let djLive = false;
let wasRemovedFromLive = false;
let hostingLive = false;
let activeHostPeerId = null;
let activeHostUserId = null;
let hostPeers = new Map();
let blockedAudienceKeys = new Set();
let bannedUserIds = new Set();
let banRefreshTimer = 0;
let viewerPeer = null;
let viewerPeerId = null;
let pendingViewerCandidates = [];
let remoteStream = null;
let audioContext = null;
let mixDestination = null;
let masterGainNode = null;
let localMonitorGainNode = null;
let localMonitorEnabled = true;
let djEffectsGainNode = null;
let djEffectsEnabled = true;
let masterAnalyser = null;
let masterMeterSamples = null;
let lastMixerMeterUpdate = 0;
const mixerMeterInterval = 1000 / 30;
let deckAnalyserNodes = {};
let deckAnalyserSamples = {};
let deckAudioNodes = {};
let deckFilterNodes = {};
let deckEqNodes = {};
let graphicEqNodes = {};
let recorder = null;
let recordingChunks = [];
let recordingObjectUrls = [];
let currentRadioTrackTitle = "";
let publicQueue = [];
const publicRadioDataLoaded = new Set();
let reactionCount = 0;
let lastReactionAt = 0;
let djSchedule = [];
let songRequests = [];
let microphoneStream = null;
let microphoneSourceNode = null;
let microphoneGainNode = null;
let microphoneMonitorGainNode = null;
let microphoneAnalyserNode = null;
let microphoneSamples = null;
let microphoneEchoDelayNode = null;
let microphoneEchoGainNode = null;
let microphoneReverbNode = null;
let microphoneReverbGainNode = null;
let microphoneMuted = false;
let microphoneMonitorEnabled = false;
let microphoneStartingLive = false;
let microphoneMeterFrame = 0;
let microphoneLastVoiceAt = 0;
let microphoneDucked = false;
let roomSignalQueue = Promise.resolve();
const localPeerId = window.crypto && crypto.randomUUID
  ? crypto.randomUUID()
  : `dj-${Date.now()}-${Math.random().toString(36).slice(2)}`;

Object.values(audioDecks).forEach(({ audio }) => {
  audio.crossOrigin = "anonymous";
  if ("preservesPitch" in audio) audio.preservesPitch = false;
});
Object.values(cueAudioElements).forEach((audio) => {
  audio.preload = "metadata";
  audio.crossOrigin = "anonymous";
  if ("preservesPitch" in audio) audio.preservesPitch = false;
});

function setMessage(element, message, kind) {
  if (!element) return;
  element.textContent = message;
  element.classList.remove("is-error", "is-success");
  if (kind) element.classList.add(`is-${kind}`);
  if ((kind === "error" || kind === "success") && window.siteNotify) {
    window.siteNotify(message, { type: kind });
  }
}

function setConnection(message, kind) {
  setMessage(connectionMessage, message, kind);
}

function setAdminMessage(message, kind) {
  setMessage(adminNotice, message, kind);
}

function getActiveDjName() {
  return activeDjSelect.value || "DJ Dario";
}

function getAudiencePresenceKey(user = currentUser) {
  return user && !user.is_anonymous ? user.id : guestPresenceKey;
}

function setProfileMessage(message, kind) {
  setMessage(profileNotice, message, kind);
}

function reportError(error, element, prefix) {
  const detail = error && error.message ? error.message : String(error);
  const message = `${prefix}: ${detail}`;
  setMessage(element, message, "error");
}

function isMissingSchemaObject(error, objectName) {
  const code = String(error && error.code || "").toUpperCase();
  const detail = `${code} ${error && error.message || ""} ${error && error.details || ""}`.toLowerCase();
  const isSchemaCacheError = detail.includes("schema cache")
    && (detail.includes("function") || detail.includes("column"));
  return detail.includes(objectName.toLowerCase())
    && (["PGRST202", "PGRST204", "PGRST205", "42P01", "42703", "42883"].includes(code) || isSchemaCacheError);
}

function getAdminToolsMigrationHint(error) {
  const missingAdminObjects = [
    "announcement",
    "user_bans",
    "is_current_user_banned",
    "dj_activity_last_week",
    "dj_set_user_ban",
    "dj_revoke_user_ban"
  ];
  const missingRadioObjects = [
    "dj_schedule",
    "song_requests",
    "dj_public_recent_tracks",
    "played_on_air",
    "artwork_url",
    "bpm"
  ];
  if (missingAdminObjects.some((name) => isMissingSchemaObject(error, name))) {
    return "Executa supabase/migrations/20261212190000_admin_moderation_tools.sql no SQL Editor.";
  }
  if (missingRadioObjects.some((name) => isMissingSchemaObject(error, name))) {
    return "Executa supabase/migrations/20261212195000_public_radio_features.sql no SQL Editor.";
  }
  return "";
}

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function displayAvatar(container, url, fallback, allowLocalPreview = false) {
  container.replaceChildren();
  const safeUrl = safeImageUrl(url) || (allowLocalPreview && url.startsWith("blob:") ? url : "");
  if (safeUrl) {
    const image = document.createElement("img");
    image.src = safeUrl;
    image.alt = "";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => {
      container.replaceChildren(document.createTextNode(fallback || "?"));
    }, { once: true });
    container.append(image);
  } else {
    container.textContent = fallback || "?";
  }
}

function updateProfilePhotoPreview() {
  if (profilePreviewObjectUrl) {
    URL.revokeObjectURL(profilePreviewObjectUrl);
    profilePreviewObjectUrl = "";
  }

  const file = profilePhotoFile.files[0];
  let previewUrl = profileAvatarUrl.value.trim()
    || safeImageUrl(currentUser && currentUser.user_metadata
      && (currentUser.user_metadata.avatar_url || currentUser.user_metadata.picture) || "");
  if (file) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      profilePhotoFile.value = "";
      setProfileMessage("Escolha PNG, JPG ou WebP com até 5 MB.", "error");
    } else {
      profilePreviewObjectUrl = URL.createObjectURL(file);
      previewUrl = profilePreviewObjectUrl;
    }
  }
  displayAvatar(profileAvatarPreview, previewUrl, "♪", true);
}

function setAccount(session) {
  currentUser = session ? session.user : null;
  if (!currentUser) {
    isUserBanned = false;
    accountName.textContent = "Ouvir sem conta";
    displayAvatar(accountAvatar, "", "♪");
    googleLogin.hidden = false;
    googleLoginLabel.textContent = "Continuar com Google";
    googleLogin.setAttribute("aria-label", "Entrar com Google");
    logoutButton.hidden = true;
    profileCard.hidden = true;
    chatInput.disabled = true;
    chatForm.querySelector(".chat-submit").disabled = true;
    emojiToggle.disabled = true;
    closeLiveEmojiPanel();
    chatInput.placeholder = "Entre com Google para conversar…";
    chatNotice.textContent = "Você pode ouvir sem iniciar sessão. Inicie sessão com Google para participar no chat.";
    updateSongRequestControls();
    return;
  }

  const metadata = currentUser.user_metadata || {};
  const fallbackName = metadata.full_name || metadata.name || currentUser.email || "Espectador";
  const avatar = currentProfile && currentProfile.avatar_url
    ? currentProfile.avatar_url
    : metadata.avatar_url || metadata.picture || "";
  accountName.textContent = currentProfile && currentProfile.display_name
    ? currentProfile.display_name
    : fallbackName;
  displayAvatar(accountAvatar, avatar, fallbackName.charAt(0).toUpperCase());
  const anonymousUser = currentUser.is_anonymous === true;
  googleLogin.hidden = !anonymousUser;
  googleLoginLabel.textContent = anonymousUser ? "Conectar Google" : "Continuar com Google";
  googleLogin.setAttribute("aria-label", anonymousUser ? "Associar conta Google" : "Entrar com Google");
  logoutButton.hidden = false;
  profileCard.hidden = false;
  chatInput.disabled = isUserBanned;
  chatForm.querySelector(".chat-submit").disabled = isUserBanned;
  emojiToggle.disabled = isUserBanned;
  chatInput.placeholder = "Escreva no chat…";
  chatNotice.textContent = isUserBanned
    ? "Esta conta está bloqueada para enviar mensagens no chat."
    : "Respeita a comunidade e mantenha a conversa cordial.";
  updateSongRequestControls();
}

function updateSongRequestControls() {
  const allowed = Boolean(currentUser && !currentUser.is_anonymous && !isUserBanned);
  $("#songRequestForm").querySelectorAll("input,button").forEach((control) => {
    control.disabled = !allowed;
  });
  $("#songRequestNotice").textContent = allowed
    ? "Os pedidos ficam visíveis apenas para os DJs."
    : currentUser && isUserBanned
      ? "Esta conta está bloqueada para enviar pedidos."
      : "Entre com Google para pedir uma música.";
}

function requireRemoteAdmin() {
  if (!client || !currentUser || !isAdmin || !navigator.onLine) {
    setAdminMessage("Entre com o usuário DJ autorizado e liga o Supabase para alterar dados online.", "error");
    return false;
  }
  return true;
}

function refreshCustomSelect(select) {
  const component = select.nextElementSibling;
  if (!component || !component.classList.contains("custom-select-component")) return;
  const trigger = component.querySelector(".custom-select-trigger");
  const label = component.querySelector(".custom-select-value");
  const selectedOption = select.selectedOptions[0];
  label.textContent = selectedOption ? selectedOption.textContent : "Escolher";
  trigger.disabled = select.disabled;
  component.querySelectorAll('[role="option"]').forEach((optionButton, index) => {
    const sourceOption = select.options[index];
    if (!sourceOption) return;
    optionButton.dataset.value = sourceOption.value;
    optionButton.textContent = sourceOption.textContent;
    optionButton.disabled = sourceOption.disabled;
    const selected = optionButton.dataset.value === select.value;
    optionButton.setAttribute("aria-selected", String(selected));
    optionButton.classList.toggle("is-selected", selected);
  });
}

function enhanceCustomSelect(select) {
  if (!select.id || select.dataset.customSelectReady === "true") return;
  const component = document.createElement("div");
  component.className = "custom-select-component";
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "custom-select-trigger";
  trigger.id = `${select.id}CustomTrigger`;
  trigger.setAttribute("role", "combobox");
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  const label = document.createElement("span");
  label.className = "custom-select-value";
  const labels = [...select.labels];
  const labelText = labels[0]?.textContent.trim() || select.id;
  labels.forEach((selectLabel) => { selectLabel.htmlFor = trigger.id; });
  trigger.setAttribute("aria-label", labelText);
  const chevron = document.createElement("span");
  chevron.className = "custom-select-chevron";
  chevron.setAttribute("aria-hidden", "true");
  trigger.append(label, chevron);

  const menu = document.createElement("div");
  menu.className = "custom-select-menu";
  menu.id = `${select.id}CustomOptions`;
  menu.setAttribute("role", "listbox");
  menu.setAttribute("aria-label", labelText);
  menu.hidden = true;
  trigger.setAttribute("aria-controls", menu.id);
  [...select.options].forEach((option) => {
    const optionButton = document.createElement("button");
    optionButton.type = "button";
    optionButton.className = "custom-select-option";
    optionButton.setAttribute("role", "option");
    optionButton.dataset.value = option.value;
    optionButton.textContent = option.textContent;
    optionButton.disabled = option.disabled;
    optionButton.addEventListener("click", () => {
      if (select.disabled || option.disabled) return;
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      refreshCustomSelect(select);
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      trigger.focus({ preventScroll: true });
    });
    menu.append(optionButton);
  });
  component.append(trigger, menu);

  const openMenu = (last = false) => {
    if (select.disabled) return;
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    const options = [...menu.querySelectorAll('[role="option"]:not(:disabled)')];
    const selected = options.find((option) => option.dataset.value === select.value);
    (last ? options[options.length - 1] : selected || options[0])?.focus();
  };
  const closeMenu = (restoreFocus = false) => {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) trigger.focus({ preventScroll: true });
  };
  trigger.addEventListener("click", () => {
    if (menu.hidden) openMenu();
    else closeMenu();
  });
  trigger.addEventListener("keydown", (event) => {
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      openMenu(event.key === "ArrowUp");
    }
  });
  menu.addEventListener("keydown", (event) => {
    const options = [...menu.querySelectorAll('[role="option"]:not(:disabled)')];
    const index = options.indexOf(document.activeElement);
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = index < 0
        ? direction > 0 ? 0 : options.length - 1
        : (index + direction + options.length) % options.length;
      options[nextIndex]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      (event.key === "Home" ? options[0] : options[options.length - 1])?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      document.activeElement.click();
    }
  });
  document.addEventListener("click", (event) => {
    if (!component.contains(event.target)) closeMenu();
  });
  select.addEventListener("change", () => refreshCustomSelect(select));
  select.form?.addEventListener("reset", () => window.setTimeout(() => refreshCustomSelect(select), 0));
  select.classList.add("custom-select-source");
  select.dataset.customSelectReady = "true";
  select.setAttribute("aria-hidden", "true");
  select.tabIndex = -1;
  select.insertAdjacentElement("afterend", component);
  refreshCustomSelect(select);
}

function setRemoteFormsDisabled(disabled) {
  $("#liveSettingsForm").querySelectorAll("input,button,textarea").forEach((control) => { control.disabled = disabled; });
  $("#uploadForm").querySelectorAll("input,button").forEach((control) => { control.disabled = disabled; });
  $("#audienceBanForm").querySelectorAll("input,button,select,textarea").forEach((control) => { control.disabled = disabled; });
  $("#djAdminForm").querySelectorAll("input,button").forEach((control) => { control.disabled = disabled; });
  $("#djScheduleForm").querySelectorAll("input,button,select").forEach((control) => { control.disabled = disabled; });
  document.querySelectorAll(".custom-select-component").forEach((component) => {
    const select = component.previousElementSibling;
    const trigger = component.querySelector(".custom-select-trigger");
    if (select instanceof HTMLSelectElement) {
      trigger.disabled = select.disabled;
      if (select.disabled) {
        component.querySelector(".custom-select-menu").hidden = true;
        trigger.setAttribute("aria-expanded", "false");
      }
    }
  });
}

async function openOfflineDatabase() {
  if (!("indexedDB" in window)) throw new Error("Este navegador não oferece armazenamento offline.");
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("dario-slash-offline-audio", 3);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("tracks")) {
        database.createObjectStore("tracks", { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains("logs")) {
        database.createObjectStore("logs", { keyPath: "local_id", autoIncrement: true });
      }
      if (!database.objectStoreNames.contains("recordings")) {
        database.createObjectStore("recordings", { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Não foi possível abrir o armazenamento offline."));
  });
}

async function saveOfflineRecording(record) {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("recordings", "readwrite");
    transaction.objectStore("recordings").add(record);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Não foi possível salvar a gravação neste dispositivo."));
    };
  });
}

async function getOfflineRecordings() {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction("recordings", "readonly").objectStore("recordings").getAll();
    request.onsuccess = () => {
      database.close();
      resolve(request.result || []);
    };
    request.onerror = () => {
      database.close();
      reject(request.error || new Error("Não foi possível ler as gravações deste dispositivo."));
    };
  });
}

async function deleteOfflineRecording(id) {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("recordings", "readwrite");
    transaction.objectStore("recordings").delete(id);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Não foi possível apagar a gravação."));
    };
  });
}

async function getOfflineTrack(trackId) {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction("tracks", "readonly").objectStore("tracks").get(trackId);
    request.onsuccess = () => {
      database.close();
      resolve(request.result || null);
    };
    request.onerror = () => {
      database.close();
      reject(request.error || new Error("Não foi possível ler a música guardada."));
    };
  });
}

async function saveOfflineTrack(record) {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("tracks", "readwrite");
    transaction.objectStore("tracks").put(record);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Não foi possível salvar a música neste dispositivo."));
    };
  });
}

async function getAllOfflineTracks() {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction("tracks", "readonly").objectStore("tracks").getAll();
    request.onsuccess = () => {
      database.close();
      resolve(request.result || []);
    };
    request.onerror = () => {
      database.close();
      reject(request.error || new Error("Não foi possível listar músicas offline."));
    };
  });
}

async function saveOfflinePlaybackLog(track) {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("logs", "readwrite");
    transaction.objectStore("logs").add({
      track_id: track.id,
      track_title: track.title,
      dj_name: getActiveDjName(),
      played_at: new Date().toISOString()
    });
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Não foi possível registar a faixa para uso offline."));
    };
  });
}

async function getOfflinePlaybackLogs() {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction("logs", "readonly").objectStore("logs").getAll();
    request.onsuccess = () => {
      database.close();
      resolve(request.result || []);
    };
    request.onerror = () => {
      database.close();
      reject(request.error || new Error("Não foi possível ler o histórico offline."));
    };
  });
}

async function deleteOfflinePlaybackLog(localId) {
  const database = await openOfflineDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("logs", "readwrite");
    transaction.objectStore("logs").delete(localId);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Não foi possível limpar o histórico offline."));
    };
  });
}

function rememberPlaylist() {
  try {
    localStorage.setItem("dj-live-last-playlist", JSON.stringify(playlist));
  } catch (error) {
    setAdminMessage(`A lista de reprodução está guardada na nuvem, mas não foi possível salvar a cópia offline: ${error.message}`, "error");
  }
}

async function restoreOfflinePlaylist() {
  try {
    const [offlineTracks, savedPlaylist] = await Promise.all([
      getAllOfflineTracks(),
      Promise.resolve(JSON.parse(localStorage.getItem("dj-live-last-playlist") || "[]"))
    ]);
    const savedAdmin = localStorage.getItem("dj-live-offline-admin") === "true";
    if (savedAdmin && (!client || !navigator.onLine)) {
      adminPanel.hidden = false;
      setRemoteFormsDisabled(true);
    }
    tracks = offlineTracks;
    const offlineById = new Map(offlineTracks.map((track) => [track.id, track]));
    playlist = savedPlaylist.map((entry) => ({
      ...entry,
      tracks: offlineById.get(entry.tracks && entry.tracks.id) || entry.tracks
    })).filter((entry) => entry.tracks);
    populateDeckSelects();
    renderLibrary();
    renderPlaylist();
    if (playlist.length) {
      setAdminMessage("Modo offline: Auto DJ disponível com as músicas descarregadas neste navegador.", "success");
    }
  } catch (error) {
    setAdminMessage(`Não foi possível recuperar a biblioteca offline: ${error.message}`, "error");
  }
}

function renderLiveTitle(title) {
  const liveTitle = title || "Dario & Slash na mesa";
  $("#streamTitle").textContent = liveTitle;
  $("#streamTitleInput").value = liveTitle;
}

function renderAnnouncement(message) {
  const announcement = $("#liveAnnouncement");
  announcement.textContent = message || "";
  announcement.hidden = !message;
}

function isSameAccountLiveHost() {
  if (!currentUser) return false;
  if (activeHostUserId === currentUser.id) return true;
  if (!liveRoomChannel) return false;
  return Object.values(liveRoomChannel.presenceState()).flat().some((member) => (
    member.role === "dj" && member.live && member.user_id === currentUser.id
  ));
}

function renderLiveState(live, djName = liveDjName) {
  if (djName) liveDjName = djName;
  if (live && !hostingLive && autoDj) stopAutoDj();
  const indicator = $("#liveIndicator");
  indicator.classList.toggle("is-live", live);
  $("#liveLabel").textContent = live ? "TRANSMISSÃO ATIVE" : "FORA DO AR";
  $("#liveDjCredit").textContent = live ? `${liveDjName} no comando` : "DJ Dario × DJ Slash";
  $("#stageKicker").textContent = live ? `${liveDjName.toUpperCase()} · NO AR` : "RÁDIO PRONTA";
  const activeTrack = currentTrackState();
  const hasTrack = activeTrack.title && activeTrack.title !== "Nenhuma faixa";
  const hasMicrophone = Boolean(microphoneStream && !microphoneMuted);
  $("#stageMessage").textContent = live
    ? hostingLive && !hasTrack
      ? hasMicrophone
        ? "Transmissão ativa com microfone. Fale para enviar sua voz aos ouvintes."
        : "Transmissão ativa sem música. Ative o microfone ou carregue uma faixa para enviar áudio."
      : "A transmissão WebRTC está ativa. Conectando o áudio da mesa…"
    : "Os DJs não estão a emitir neste momento. Consulta a programação e o histórico.";
  $("#streamPlatform").textContent = live ? "TRANSMISSÃO WEBRTC · DJ LIGADO" : "SEM TRANSMISSÃO · RÁDIO EM PAUSA";
  setMessage(roomNotice, live
    ? "Os DJs estão ao vivo. Conectando o áudio da mesa…"
    : "Sem transmissão neste momento. Você pode consultar a programação e as últimas músicas.");
  streamFrame.classList.toggle("is-live", live);
  if (!live) {
    $("#viewerVideo").hidden = true;
    $("#viewerAudio").hidden = true;
    $("#nowPlaying").hidden = true;
    streamFrame.classList.remove("has-now-playing");
    streamPlaceholder.hidden = false;
  } else if (!remoteStream) {
    streamPlaceholder.hidden = false;
  }
  const ownTransmission = isSameAccountLiveHost();
  $("#liveListenerControls").hidden = !live || hostingLive || ownTransmission;
  if (live && ownTransmission && hasTrack) {
    $("#stageMessage").textContent = "A sua mesa já está a tocar localmente; a audição da transmissão fica desligada para evitar duplicação.";
  }
  $("#recordMixButton").disabled = !hostingLive;
  $("#startLiveButton").hidden = !isAdmin || hostingLive || live;
  $("#stopLiveButton").hidden = !hostingLive;
  updateLiveListenerControls();
  renderPlaylist();
}

function setNowPlayingArtwork(url) {
  const artwork = $("#nowPlayingArtwork");
  const safeUrl = safeImageUrl(url || "");
  artwork.replaceChildren();
  if (!safeUrl) {
    artwork.textContent = "♪";
    artwork.classList.remove("has-artwork");
    return;
  }
  const image = document.createElement("img");
  image.src = safeUrl;
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.addEventListener("error", () => setNowPlayingArtwork(""), { once: true });
  artwork.append(image);
  artwork.classList.add("has-artwork");
}

function renderNowPlaying(title, deckName, playing, isAutoDj = autoDj, djName = liveDjName, artworkUrl = "") {
  if (!title || title === "Nenhuma faixa") {
    currentRadioTrackTitle = "";
    $("#nowPlaying").hidden = true;
    streamFrame.classList.remove("has-now-playing");
    $("#nowPlayingProgress").style.width = "0%";
    updatePublicUpcoming();
    return;
  }
  currentRadioTrackTitle = title;
  $("#nowPlayingTitle").textContent = title;
  setNowPlayingArtwork(artworkUrl);
  const deckLabel = isAutoDj ? "AUTO DJ" : deckName === "A" || deckName === "B" ? `DECK ${deckName}` : "MESA DJ";
  $("#nowPlayingDeck").textContent = `${djName || "DJ"} · ${deckLabel} · ${playing ? "A TOCAR" : "PAUSADO"}`;
  const nowPlaying = $("#nowPlaying");
  nowPlaying.hidden = false;
  nowPlaying.classList.toggle("is-playing", Boolean(playing));
  streamFrame.classList.add("has-now-playing");
  $("#stageKicker").textContent = playing ? "TOCANDO AGORA" : "EM PAUSA";
  $("#stageMessage").textContent = title;
  updateNowPlayingProgress(deckName);
  const safeArtworkUrl = safeImageUrl(artworkUrl);
  if ("mediaSession" in navigator && "MediaMetadata" in window) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: djName || "DJ Dario & DJ Slash",
      album: "DJ Dario & DJ Slash · Rádio",
      artwork: safeArtworkUrl ? [{ src: safeArtworkUrl, sizes: "512x512" }] : []
    });
  }
  updatePublicUpcoming();
}

function updateNowPlayingProgress(deckName) {
  const deck = audioDecks[deckName];
  const duration = deck && deck.audio.duration;
  const progress = deck && Number.isFinite(duration) && duration > 0
    ? Math.min(100, Math.max(0, deck.audio.currentTime / duration * 100))
    : 0;
  $("#nowPlayingProgress").style.width = `${progress}%`;
}

function getViewerMediaElement() {
  return $("#viewerVideo").hidden ? $("#viewerAudio") : $("#viewerVideo");
}

function updateLiveListenerControls() {
  const media = getViewerMediaElement();
  const available = Boolean(media.srcObject && media.srcObject.getTracks().some((track) => track.readyState === "live"));
  const controls = $("#liveListenerControls");
  const button = $("#liveListenerToggle");
  const volume = $("#liveListenerVolume");
  const label = $("#liveListenerLabel");
  const status = $("#liveListenerStatus");
  controls.hidden = !djLive || hostingLive;
  button.disabled = !available;
  label.textContent = available
    ? media.paused ? "Ouvir ao vivo" : "Pausar áudio"
    : djLive ? "Conectando à transmissão…" : "À aguarde da transmissão";
  button.setAttribute("aria-label", available && !media.paused ? "Pausar a transmissão ao vivo" : "Ouvir a transmissão ao vivo");
  button.setAttribute("aria-pressed", String(available && !media.paused));
  volume.disabled = !available;
  status.textContent = available
    ? media.paused ? "Conexão ao vivo. Toque para ouvir." : "Você está ouvindo a transmissão em tempo real."
    : djLive ? "Estabelecendo conexão com o áudio da mesa DJ…" : "A transmissão está indisponível neste momento.";
}

function currentTrackState() {
  let deckName = currentDeck;
  if (!autoDj) {
    const playingDecks = Object.entries(audioDecks)
      .filter(([, deck]) => !deck.audio.paused && !deck.audio.ended)
      .map(([name]) => name);
    if (playingDecks.length === 1) deckName = playingDecks[0];
    else if (playingDecks.length > 1) deckName = Number($("#crossfader").value) < 50 ? "A" : "B";
  }
  const deck = audioDecks[deckName];
  return {
    title: deck.title.textContent,
    deck: deckName,
    playing: !deck.audio.paused && !deck.audio.ended,
    autoDj,
    djName: getActiveDjName(),
    playlistOwnerId: selectedPlaylistOwnerId,
    artworkUrl: deck.track && deck.track.artwork_url || ""
  };
}

function logDeckPlayback(deckName, track = audioDecks[deckName].track) {
  if (!track) return;
  const deck = audioDecks[deckName];
  const trackKey = track.id || `local:${track.title}`;
  if (hostingLive && deck.lastOnAirTrackKey === trackKey) return;
  if (hostingLive) deck.lastOnAirTrackKey = trackKey;
  logPlayback(track).catch((error) => reportError(error, adminNotice, "Falha ao registar a reprodução"));
}

function announceDeck(deckName, playing) {
  const deck = audioDecks[deckName];
  if (!deck || !deck.title.textContent || deck.title.textContent === "Nenhuma faixa") return;
  if (djLive && !hostingLive) return;
  const artworkUrl = deck.track && deck.track.artwork_url || "";
  if (djLive) renderNowPlaying(deck.title.textContent, deckName, playing, autoDj, getActiveDjName(), artworkUrl);
  if (hostingLive) {
    sendRoomSignal({
      type: "track-state",
      from: localPeerId,
      title: deck.title.textContent,
      deck: deckName,
      playing,
      autoDj,
      djName: getActiveDjName(),
      playlistOwnerId: selectedPlaylistOwnerId,
      artworkUrl
    }).catch((error) => reportError(error, roomNotice, "Não foi possível atualizar a faixa ao vivo"));
  }
}

async function loadStreamSettings() {
  const { data, error } = await client.from("live_settings")
    .select("title,announcement").eq("id", 1).single();
  if (error) throw error;
  renderLiveTitle(data.title);
  renderAnnouncement(data.announcement);
  $("#announcementInput").value = data.announcement || "";
}

async function saveStreamSettings(event) {
  event.preventDefault();
  if (!requireRemoteAdmin()) return;
  const title = $("#streamTitleInput").value.trim();
  const announcement = $("#announcementInput").value.trim();
  try {
    const { error } = await client.from("live_settings").update({
      title,
      announcement,
      updated_by: currentUser.id,
      updated_at: new Date().toISOString()
    }).eq("id", 1);
    if (error) throw error;
    await logAdminAction("Atualizou as configurações da live", { title, announcement });
    renderLiveTitle(title);
    renderAnnouncement(announcement);
    setAdminMessage("Configurações da live guardadas.", "success");
  } catch (error) {
    reportError(error, adminNotice, "Não foi possível salvar o nome da live");
  }
}

async function sendRoomSignal(payload) {
  if (!liveRoomChannel || !roomChannelReady) throw new Error("A sala em tempo real ainda não está ligada.");
  const status = await liveRoomChannel.send({ type: "broadcast", event: "signal", payload });
  if (status !== "ok") throw new Error(`O sinal da live não foi enviado (${status}).`);
}

async function updateRoomPresence() {
  if (!liveRoomChannel || !roomChannelReady) return;
  const metadata = currentUser && currentUser.user_metadata || {};
  const fallbackName = metadata.full_name || metadata.name
    || currentUser && currentUser.email?.split("@")[0] || "Espectador";
  const { error } = await liveRoomChannel.track({
    peer_id: localPeerId,
    role: hostingLive ? "dj" : "viewer",
    live: hostingLive,
    dj_name: hostingLive ? getActiveDjName() : null,
    user_id: currentUser && currentUser.id || null,
    playlist_owner_id: hostingLive ? selectedPlaylistOwnerId : null,
    display_name: currentProfile && currentProfile.display_name || fallbackName,
    avatar_url: currentProfile && currentProfile.avatar_url
      || safeImageUrl(metadata.avatar_url || metadata.picture || ""),
    is_authenticated: Boolean(currentUser && !currentUser.is_anonymous),
    is_admin: isAdmin,
    joined_at: new Date().toISOString()
  });
  if (error) throw error;
}

function ensureAudioGraph() {
  if (audioContext) return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) throw new Error("Este navegador não suporta transmissão de áudio ao vivo.");
  audioContext = new AudioContextConstructor();
  mixDestination = audioContext.createMediaStreamDestination();
  masterGainNode = audioContext.createGain();
  masterAnalyser = audioContext.createAnalyser();
  localMonitorGainNode = audioContext.createGain();
  localMonitorGainNode.gain.value = localMonitorEnabled ? 1 : 0;
  djEffectsGainNode = audioContext.createGain();
  djEffectsGainNode.gain.value = djEffectsEnabled ? Number($("#djEffectLevel").value) : 0;
  deckAnalyserNodes = {};
  deckAnalyserSamples = {};
  masterAnalyser.fftSize = 256;
  masterMeterSamples = new Uint8Array(masterAnalyser.fftSize);
  masterGainNode.connect(localMonitorGainNode);
  localMonitorGainNode.connect(audioContext.destination);
  masterGainNode.connect(mixDestination);
  masterGainNode.connect(masterAnalyser);
  djEffectsGainNode.connect(masterGainNode);
  deckAudioNodes = {};
  deckFilterNodes = {};
  deckEqNodes = {};
  graphicEqNodes = {};
  Object.entries(audioDecks).forEach(([name, deck]) => {
    const source = audioContext.createMediaElementSource(deck.audio);
    const equalizer = {
      high: audioContext.createBiquadFilter(),
      mid: audioContext.createBiquadFilter(),
      low: audioContext.createBiquadFilter()
    };
    const filter = audioContext.createBiquadFilter();
    const analyser = audioContext.createAnalyser();
    const gain = audioContext.createGain();
    equalizer.high.type = "highshelf";
    equalizer.high.frequency.value = 5000;
    equalizer.high.gain.value = Number(deck.eq.high.value);
    equalizer.mid.type = "peaking";
    equalizer.mid.frequency.value = 1000;
    equalizer.mid.Q.value = .8;
    equalizer.mid.gain.value = Number(deck.eq.mid.value);
    equalizer.low.type = "lowshelf";
    equalizer.low.frequency.value = 200;
    equalizer.low.gain.value = Number(deck.eq.low.value);
    const graphicEq = deck.graphicEq.map((input, index) => {
      const node = audioContext.createBiquadFilter();
      node.type = GRAPHIC_EQ_BANDS[index].type;
      node.frequency.value = GRAPHIC_EQ_BANDS[index].frequency;
      node.Q.value = .85;
      node.gain.value = Number(input.value);
      return node;
    });
    filter.type = deck.filterType;
    filter.frequency.value = deck.filterEnabled ? Number(deck.filterFrequency.value) : 20000;
    filter.Q.value = .7;
    analyser.fftSize = 1024;
    source.connect(equalizer.high);
    equalizer.high.connect(equalizer.mid);
    equalizer.mid.connect(equalizer.low);
    let previousNode = equalizer.low;
    graphicEq.forEach((node) => {
      previousNode.connect(node);
      previousNode = node;
    });
    previousNode.connect(filter);
    filter.connect(analyser);
    analyser.connect(gain);
    gain.connect(masterGainNode);
    deckAnalyserNodes[name] = analyser;
    deckAnalyserSamples[name] = new Uint8Array(analyser.fftSize);
    deckEqNodes[name] = equalizer;
    graphicEqNodes[name] = graphicEq;
    deckFilterNodes[name] = filter;
    deckAudioNodes[name] = gain;
    deck.audio.volume = 1;
  });
  applyMixer();
  requestAnimationFrame(updateMixerMeter);
}

function getAudioPlaybackError(error) {
  if (error && error.name === "NotAllowedError") {
    return new Error("O navegador bloqueou o áudio. Toca ou clique no botão da ação pretendida; não precisas de manter o cursor sobre a mesa.");
  }
  return error;
}

function prepareAudioPlayback() {
  if (!(window.AudioContext || window.webkitAudioContext)) return Promise.resolve();
  ensureAudioGraph();
  return audioContext.resume().catch((error) => {
    throw getAudioPlaybackError(error);
  });
}

function updateDeckEq(deckName, band) {
  const deck = audioDecks[deckName];
  const input = deck && deck.eq[band];
  if (!input) return;
  const value = Number(input.value);
  const label = band[0].toUpperCase() + band.slice(1);
  const valueText = `${value > 0 ? "+" : ""}${value.toFixed(1)} dB`;
  $(`#deck${deckName}Eq${label}Value`).textContent = valueText;
  input.closest(".eq-knob").style.setProperty("--knob-angle", `${((value + 12) / 24) * 270 - 135}deg`);
  input.setAttribute("aria-valuetext", `${valueText} ${band === "high" ? "de agudos" : band === "mid" ? "de médios" : "de graves"}`);
  const node = deckEqNodes[deckName] && deckEqNodes[deckName][band];
  if (node && audioContext) node.gain.setTargetAtTime(value, audioContext.currentTime, .035);
}

const GRAPHIC_EQ_BANDS = [
  { frequency: 60, label: "60 Hz", type: "lowshelf" },
  { frequency: 150, label: "150 Hz", type: "peaking" },
  { frequency: 400, label: "400 Hz", type: "peaking" },
  { frequency: 1000, label: "1 kHz", type: "peaking" },
  { frequency: 2400, label: "2.4 kHz", type: "peaking" },
  { frequency: 15000, label: "15 kHz", type: "highshelf" }
];
const GRAPHIC_EQ_POINTS = [90, 190, 290, 390, 490, 590];
const GRAPHIC_EQ_ZERO_Y = 135;
const GRAPHIC_EQ_PIXELS_PER_DB = 7.5;

function updateGraphicEq(deckName, bandIndex) {
  const deck = audioDecks[deckName];
  const input = deck && deck.graphicEq[bandIndex];
  if (!input) return;
  const value = Number(input.value);
  const y = GRAPHIC_EQ_ZERO_Y - value * GRAPHIC_EQ_PIXELS_PER_DB;
  const point = $(`[data-graphic-eq-point="${deckName}:${bandIndex}"]`);
  const valueOutput = $(`[data-graphic-eq-value="${deckName}:${bandIndex}"]`);
  if (point) point.setAttribute("cy", String(y));
  if (valueOutput) valueOutput.textContent = `${value > 0 ? "+" : ""}${value.toFixed(1)} dB`;
  input.setAttribute("aria-valuetext", `${value > 0 ? "+" : ""}${value.toFixed(1)} dB em ${GRAPHIC_EQ_BANDS[bandIndex].label}`);

  const values = deck.graphicEq.map((control) => Number(control.value));
  const coordinates = values.map((bandValue, index) => `${GRAPHIC_EQ_POINTS[index]} ${GRAPHIC_EQ_ZERO_Y - bandValue * GRAPHIC_EQ_PIXELS_PER_DB}`);
  const curve = `M ${coordinates.join(" L ")}`;
  const area = `M ${GRAPHIC_EQ_POINTS[0]} 225 L ${coordinates.join(" L ")} L ${GRAPHIC_EQ_POINTS[GRAPHIC_EQ_POINTS.length - 1]} 225 Z`;
  const svg = $(`[data-graphic-eq-deck="${deckName}"]`);
  if (svg) {
    svg.querySelector(".graphic-eq-curve").setAttribute("d", curve);
    svg.querySelector(".graphic-eq-area").setAttribute("d", area);
  }
  const node = graphicEqNodes[deckName] && graphicEqNodes[deckName][bandIndex];
  if (node && audioContext) node.gain.setTargetAtTime(value, audioContext.currentTime, .04);
}

function syncGraphicEqPreset(deckName) {
  const button = $(`[data-graphic-eq-action="${deckName}:muffle"]`);
  if (!button) return;
  const active = audioDecks[deckName].graphicEqPreset === "muffled";
  button.setAttribute("aria-pressed", String(active));
  button.classList.toggle("is-active", active);
}

function resetGraphicEq(deckName) {
  const deck = audioDecks[deckName];
  if (!deck) return;
  deck.graphicEqPreset = null;
  deck.graphicEqPresetValues = null;
  deck.graphicEq.forEach((input, index) => {
    input.value = "0";
    updateGraphicEq(deckName, index);
  });
  syncGraphicEqPreset(deckName);
  saveDeckMeta(deck);
}

function toggleGraphicEqMuffle(deckName) {
  const deck = audioDecks[deckName];
  if (!deck) return;
  if (deck.graphicEqPreset === "muffled") {
    deck.graphicEq.forEach((input, index) => {
      input.value = String(deck.graphicEqPresetValues[index] ?? 0);
      updateGraphicEq(deckName, index);
    });
    deck.graphicEqPreset = null;
    deck.graphicEqPresetValues = null;
  } else {
    deck.graphicEqPresetValues = deck.graphicEq.map((input) => Number(input.value));
    deck.graphicEqPreset = "muffled";
    [2, 1, 0, -2, -6, -10].forEach((value, index) => {
      deck.graphicEq[index].value = String(value);
      updateGraphicEq(deckName, index);
    });
  }
  syncGraphicEqPreset(deckName);
  saveDeckMeta(deck);
}

function syncDeckEqPresetButtons(deckName) {
  document.querySelectorAll(`[data-eq-preset^="${deckName}:"]`).forEach((button) => {
    const active = audioDecks[deckName].eqPreset === button.dataset.eqPreset.split(":")[1];
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("is-active", active);
  });
}

function clearDeckEqPreset(deckName) {
  const deck = audioDecks[deckName];
  deck.eqPreset = null;
  deck.eqPresetValues = null;
  syncDeckEqPresetButtons(deckName);
}

function toggleDeckEqPreset(deckName, presetName) {
  const deck = audioDecks[deckName];
  const profiles = {
    bass: { high: 0, mid: 1, low: 8 },
    remix: { high: 3, mid: 4, low: 6 },
    muffled: { high: -9, mid: -4, low: 3 }
  };
  const profile = profiles[presetName];
  if (!profile) throw new Error("Padrão sonora desconhecida.");
  const presetLabel = { bass: "Graves +", remix: "Remix", muffled: "Abafado" }[presetName];

  if (deck.eqPreset === presetName) {
    Object.entries(deck.eqPresetValues || {}).forEach(([band, value]) => {
      deck.eq[band].value = String(value);
      updateDeckEq(deckName, band);
    });
    clearDeckEqPreset(deckName);
    setAdminMessage(`Padrão ${presetLabel} desligada no Deck ${deckName}.`, "success");
  } else {
    if (!deck.eqPresetValues) {
      deck.eqPresetValues = Object.fromEntries(
        Object.entries(deck.eq).map(([band, input]) => [band, Number(input.value)])
      );
    }
    deck.eqPreset = presetName;
    Object.entries(profile).forEach(([band, value]) => {
      deck.eq[band].value = String(value);
      updateDeckEq(deckName, band);
    });
    syncDeckEqPresetButtons(deckName);
    setAdminMessage(`Padrão ${presetLabel} ligada no Deck ${deckName}.`, "success");
  }
  saveDeckMeta(deck);
}

function updateMicrophoneMeter(level = 0, voiceDetected = false) {
  const isEnabled = Boolean(microphoneStream);
  const normalizedLevel = isEnabled ? Math.min(1, Math.max(0, level * 5)) : 0;
  const percentage = Math.round(normalizedLevel * 100);
  const litSegments = Math.ceil(normalizedLevel * microphoneLevelSegments.length);
  microphoneLevelSegments.forEach((segment, index) => segment.classList.toggle("is-lit", index < litSegments));
  microphoneLevelMeter.setAttribute("aria-valuenow", String(percentage));
  microphoneLevelMeter.setAttribute(
    "aria-valuetext",
    isEnabled ? `Nível de entrada do microfone: ${percentage}%` : "Microfone desligado"
  );
  microphoneInputLevel.textContent = isEnabled ? `${percentage}%` : "OFF";
  microphoneVoiceIndicator.textContent = voiceDetected ? "A FALAR" : isEnabled ? "SEM VOZ" : "OFF";
  microphoneVoiceIndicator.classList.toggle("is-speaking", voiceDetected);
}

function updateMicrophoneState() {
  const isEnabled = Boolean(microphoneStream);
  const isMonitorEnabled = isEnabled && microphoneMonitorEnabled;
  $("#microphoneButton").disabled = microphoneStartingLive;
  $("#microphoneButton").setAttribute("aria-pressed", String(isEnabled));
  $("#microphoneButtonLabel").textContent = isEnabled ? "MIC ON" : "MIC OFF";
  $("#microphoneButton").classList.toggle("is-active", isEnabled);
  $("#microphoneMuteButton").setAttribute("aria-pressed", String(microphoneMuted));
  $("#microphoneMuteButton").classList.toggle("is-active", microphoneMuted);
  $("#microphoneMonitorButton").disabled = !isEnabled;
  $("#microphoneMonitorButton").setAttribute("aria-pressed", String(isMonitorEnabled));
  $("#microphoneMonitorButton").textContent = isMonitorEnabled ? "Parar retorno local" : "Ouvir meu microfone";
  $("#microphoneMonitorButton").classList.toggle("is-active", isMonitorEnabled);
  if (microphoneMonitorGainNode && audioContext) {
    microphoneMonitorGainNode.gain.setTargetAtTime(
      isMonitorEnabled && !microphoneMuted ? .55 : 0,
      audioContext.currentTime,
      .025
    );
  }
  setMessage(
    $("#microphoneStatus"),
    isEnabled
      ? `${hostingLive ? "Microfone ativo na transmissão." : microphoneStartingLive ? "Microfone ativo; iniciando a transmissão…" : "Microfone ativo; entre ao vivo para transmitir a sua voz."}${microphoneMuted ? " Microfone em mute." : isMonitorEnabled ? " Retorno local ligado; use fones." : " Para se ouvir, ative o retorno local."}`
      : "O microfone está desligado.",
    isEnabled ? "success" : null
  );
  applyMixer();
}

function updateMicrophoneEffects() {
  if (!audioContext || !microphoneEchoGainNode || !microphoneReverbGainNode) return;
  microphoneEchoGainNode.gain.setTargetAtTime(
    $("#microphoneEcho").checked && !microphoneMuted ? .24 : 0,
    audioContext.currentTime,
    .035
  );
  microphoneReverbGainNode.gain.setTargetAtTime(
    $("#microphoneReverb").checked && !microphoneMuted ? .18 : 0,
    audioContext.currentTime,
    .035
  );
}

function stopMicrophone() {
  if (!microphoneStream) return;
  cancelAnimationFrame(microphoneMeterFrame);
  microphoneStream.getTracks().forEach((track) => track.stop());
  if (microphoneSourceNode) microphoneSourceNode.disconnect();
  if (microphoneGainNode) microphoneGainNode.disconnect();
  if (microphoneMonitorGainNode) microphoneMonitorGainNode.disconnect();
  if (microphoneAnalyserNode) microphoneAnalyserNode.disconnect();
  if (microphoneEchoDelayNode) microphoneEchoDelayNode.disconnect();
  if (microphoneEchoGainNode) microphoneEchoGainNode.disconnect();
  if (microphoneReverbNode) microphoneReverbNode.disconnect();
  if (microphoneReverbGainNode) microphoneReverbGainNode.disconnect();
  microphoneStream = null;
  microphoneSourceNode = null;
  microphoneGainNode = null;
  microphoneMonitorGainNode = null;
  microphoneAnalyserNode = null;
  microphoneSamples = null;
  microphoneEchoDelayNode = null;
  microphoneEchoGainNode = null;
  microphoneReverbNode = null;
  microphoneReverbGainNode = null;
  microphoneMonitorEnabled = false;
  microphoneLastVoiceAt = 0;
  microphoneDucked = false;
  updateMicrophoneMeter();
  updateMicrophoneState();
}

function monitorMicrophoneActivity() {
  if (!microphoneAnalyserNode || !microphoneSamples) return;
  microphoneAnalyserNode.getByteTimeDomainData(microphoneSamples);
  let sum = 0;
  for (const sample of microphoneSamples) {
    const normalized = (sample - 128) / 128;
    sum += normalized * normalized;
  }
  const level = Math.sqrt(sum / microphoneSamples.length);
  const now = performance.now();
  const voiceDetected = level > .02;
  if (voiceDetected) microphoneLastVoiceAt = now;
  const voiceIsActive = now - microphoneLastVoiceAt < 480;
  updateMicrophoneMeter(level, voiceIsActive);
  const shouldDuck = $("#musicDucking").checked && voiceIsActive;
  if (shouldDuck !== microphoneDucked) {
    microphoneDucked = shouldDuck;
    applyMixer();
  }
  microphoneMeterFrame = requestAnimationFrame(monitorMicrophoneActivity);
}

async function toggleMicrophone() {
  if (!requireRemoteAdmin()) return;
  if (microphoneStream) {
    stopMicrophone();
    return;
  }
  if (djLive && !hostingLive) {
    throw new Error(`A live está com ${liveDjName}. Você poderá ativar o microfone quando essa transmissão terminar.`);
  }
  const startsLive = !hostingLive;
  if (startsLive && !roomChannelReady) {
    throw new Error("A sala ainda está conectando. Tente ativar o microfone novamente quando a conexão estiver pronta.");
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error("O microfone precisa de HTTPS ou localhost e de permissão no navegador.");
  }

  ensureAudioGraph();
  await audioContext.resume().catch((error) => {
    throw getAudioPlaybackError(error);
  });
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
    video: false
  });
  const track = stream.getAudioTracks()[0];
  if (!track) {
    stream.getTracks().forEach((item) => item.stop());
    throw new Error("O navegador não encontrou uma entrada de microfone.");
  }

  try {
    microphoneSourceNode = audioContext.createMediaStreamSource(stream);
    microphoneGainNode = audioContext.createGain();
    microphoneMonitorGainNode = audioContext.createGain();
    microphoneAnalyserNode = audioContext.createAnalyser();
    microphoneEchoDelayNode = audioContext.createDelay(1);
    microphoneEchoGainNode = audioContext.createGain();
    microphoneReverbNode = audioContext.createConvolver();
    microphoneReverbGainNode = audioContext.createGain();
    microphoneAnalyserNode.fftSize = 512;
    microphoneSamples = new Uint8Array(microphoneAnalyserNode.fftSize);
    microphoneGainNode.gain.value = microphoneMuted ? 0 : Number($("#microphoneVolume").value);
    microphoneMonitorGainNode.gain.value = 0;
    microphoneEchoDelayNode.delayTime.value = .24;
    const impulseLength = Math.floor(audioContext.sampleRate * 1.1);
    const impulse = audioContext.createBuffer(2, impulseLength, audioContext.sampleRate);
    for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
      const samples = impulse.getChannelData(channel);
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / samples.length, 3.2);
      }
    }
    microphoneReverbNode.buffer = impulse;
    microphoneSourceNode.connect(microphoneGainNode);
    microphoneGainNode.connect(microphoneAnalyserNode);
    microphoneAnalyserNode.connect(mixDestination);
    microphoneGainNode.connect(microphoneMonitorGainNode);
    microphoneMonitorGainNode.connect(audioContext.destination);
    microphoneGainNode.connect(microphoneEchoDelayNode);
    microphoneEchoDelayNode.connect(microphoneEchoGainNode);
    microphoneEchoGainNode.connect(mixDestination);
    microphoneGainNode.connect(microphoneReverbNode);
    microphoneReverbNode.connect(microphoneReverbGainNode);
    microphoneReverbGainNode.connect(mixDestination);
    updateMicrophoneEffects();
  } catch (error) {
    stream.getTracks().forEach((item) => item.stop());
    if (microphoneSourceNode) microphoneSourceNode.disconnect();
    if (microphoneGainNode) microphoneGainNode.disconnect();
    if (microphoneMonitorGainNode) microphoneMonitorGainNode.disconnect();
    if (microphoneAnalyserNode) microphoneAnalyserNode.disconnect();
    if (microphoneEchoDelayNode) microphoneEchoDelayNode.disconnect();
    if (microphoneEchoGainNode) microphoneEchoGainNode.disconnect();
    if (microphoneReverbNode) microphoneReverbNode.disconnect();
    if (microphoneReverbGainNode) microphoneReverbGainNode.disconnect();
    microphoneSourceNode = null;
    microphoneGainNode = null;
    microphoneMonitorGainNode = null;
    microphoneAnalyserNode = null;
    microphoneSamples = null;
    microphoneEchoDelayNode = null;
    microphoneEchoGainNode = null;
    microphoneReverbNode = null;
    microphoneReverbGainNode = null;
    throw error;
  }
  microphoneStream = stream;
  track.addEventListener("ended", stopMicrophone, { once: true });
  updateMicrophoneState();
  monitorMicrophoneActivity();
  if (startsLive) {
    microphoneStartingLive = true;
    updateMicrophoneState();
    try {
      await startDjLive();
    } catch (error) {
      if (!hostingLive) stopMicrophone();
      throw error;
    } finally {
      microphoneStartingLive = false;
      updateMicrophoneState();
    }
  }
}

async function toggleDeckFilter(deckName) {
  const deck = audioDecks[deckName];
  if (!deck) return;
  ensureAudioGraph();
  await audioContext.resume();
  deck.filterEnabled = !deck.filterEnabled;
  deckFilterNodes[deckName].frequency.setTargetAtTime(
    deck.filterEnabled ? Number(deck.filterFrequency.value) : 20000,
    audioContext.currentTime,
    .045
  );
  const button = $(`#deck${deckName}Filter`);
  button.setAttribute("aria-pressed", String(deck.filterEnabled));
  button.classList.toggle("is-active", deck.filterEnabled);
  button.querySelector("span").textContent = deck.filterEnabled ? "Desligar filtro" : "Conectar filtro";
}

function setDeckFilterMode(deckName, mode) {
  const supportedModes = ["lowpass", "highpass", "bandpass"];
  if (!supportedModes.includes(mode)) throw new Error("Tipo de filtro inválido.");
  const deck = audioDecks[deckName];
  if (!deck) return;
  deck.filterType = mode;
  if (deckFilterNodes[deckName]) deckFilterNodes[deckName].type = mode;
  document.querySelectorAll(`[data-filter-deck="${deckName}"]`).forEach((button) => {
    const selected = button.dataset.filterMode === mode;
    button.setAttribute("aria-pressed", String(selected));
    button.classList.toggle("is-active", selected);
  });
}

function updateDeckFilterFrequency(deckName) {
  const deck = audioDecks[deckName];
  const frequency = Number(deck.filterFrequency.value);
  deck.filterValue.textContent = frequency >= 1000
    ? `${(frequency / 1000).toFixed(frequency % 1000 ? 1 : 0)} kHz`
    : `${frequency} Hz`;
  updateRangeProgress(deck.filterFrequency);
  if (deckFilterNodes[deckName] && audioContext && deck.filterEnabled) {
    deckFilterNodes[deckName].frequency.setTargetAtTime(frequency, audioContext.currentTime, .045);
  }
}

function updateMixerMeter(timestamp) {
  if (!masterAnalyser || !masterMeterSamples) return;
  if (timestamp - lastMixerMeterUpdate < mixerMeterInterval) {
    requestAnimationFrame(updateMixerMeter);
    return;
  }
  lastMixerMeterUpdate = timestamp;
  masterAnalyser.getByteTimeDomainData(masterMeterSamples);
  let sum = 0;
  for (const sample of masterMeterSamples) {
    const normalized = (sample - 128) / 128;
    sum += normalized * normalized;
  }
  const level = Math.min(1, Math.sqrt(sum / masterMeterSamples.length) * 5);
  const meter = $("#mixerLevelMeter");
  const segments = meter.querySelectorAll(".output-meter-bars span");
  const litSegments = Math.ceil(level * segments.length);
  segments.forEach((segment, index) => segment.classList.toggle("is-lit", index < litSegments));
  meter.setAttribute("aria-valuenow", String(Math.round(level * 100)));
  meter.setAttribute("aria-valuetext", level < .001 ? "Sem sinal" : `${(20 * Math.log10(level)).toFixed(0)} dB`);
  $("#mixerOutputLevel").textContent = level < .001
    ? "-INF dB"
    : `${Math.max(-60, 20 * Math.log10(level)).toFixed(0)} dB`;
  Object.entries(audioDecks).forEach(([deckName, deck]) => {
    if (!deck.audio.paused && !deck.audio.ended) drawDeckWaveform(deckName);
  });
  requestAnimationFrame(updateMixerMeter);
}

function createEffectTone(startFrequency, endFrequency, duration, waveform, delay = 0, sweepBack = false, peak = .38) {
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  const startAt = audioContext.currentTime + delay;
  const endAt = startAt + duration;
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(startFrequency, startAt);
  if (sweepBack) {
    const middle = startAt + duration / 2;
    oscillator.frequency.linearRampToValueAtTime(endFrequency, middle);
    oscillator.frequency.linearRampToValueAtTime(startFrequency, endAt);
  } else {
    oscillator.frequency.linearRampToValueAtTime(endFrequency, endAt);
  }
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.linearRampToValueAtTime(peak, startAt + Math.min(.035, duration / 4));
  envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);
  oscillator.connect(envelope);
  envelope.connect(djEffectsGainNode);
  oscillator.start(startAt);
  oscillator.stop(endAt + .025);
}

function createHornEffect() {
  const startAt = audioContext.currentTime;
  const endAt = startAt + 1.05;
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1900, startAt);
  filter.frequency.exponentialRampToValueAtTime(1350, endAt);
  filter.Q.setValueAtTime(.7, startAt);
  envelope.gain.setValueAtTime(.0001, startAt);
  envelope.gain.linearRampToValueAtTime(.46, startAt + .04);
  envelope.gain.setValueAtTime(.46, startAt + .76);
  envelope.gain.exponentialRampToValueAtTime(.0001, endAt);
  filter.connect(envelope);
  envelope.connect(djEffectsGainNode);

  [349, 440, 523].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const voice = audioContext.createGain();
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    oscillator.detune.setValueAtTime((index - 1) * 4, startAt);
    voice.gain.setValueAtTime(index === 1 ? .33 : .27, startAt);
    oscillator.connect(voice);
    voice.connect(filter);
    oscillator.start(startAt);
    oscillator.stop(endAt + .025);
  });
}

function createKickEffect() {
  const startAt = audioContext.currentTime;
  const endAt = startAt + .32;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(155, startAt);
  oscillator.frequency.exponentialRampToValueAtTime(42, startAt + .24);
  envelope.gain.setValueAtTime(.0001, startAt);
  envelope.gain.linearRampToValueAtTime(.72, startAt + .008);
  envelope.gain.exponentialRampToValueAtTime(.0001, endAt);
  oscillator.connect(envelope);
  envelope.connect(djEffectsGainNode);
  oscillator.start(startAt);
  oscillator.stop(endAt + .025);

  const click = audioContext.createOscillator();
  const clickEnvelope = audioContext.createGain();
  click.type = "triangle";
  click.frequency.setValueAtTime(1100, startAt);
  click.frequency.exponentialRampToValueAtTime(180, startAt + .035);
  clickEnvelope.gain.setValueAtTime(.22, startAt);
  clickEnvelope.gain.exponentialRampToValueAtTime(.0001, startAt + .045);
  click.connect(clickEnvelope);
  clickEnvelope.connect(djEffectsGainNode);
  click.start(startAt);
  click.stop(startAt + .05);
}

function createNoiseBurst(duration, filterType, frequency, peak, delay = 0, decay = 2.8) {
  const startAt = audioContext.currentTime + delay;
  const frameCount = Math.max(1, Math.floor(audioContext.sampleRate * duration));
  const buffer = audioContext.createBuffer(1, frameCount, audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / samples.length, decay);
  }
  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();
  source.buffer = buffer;
  filter.type = filterType;
  filter.frequency.setValueAtTime(frequency, startAt);
  envelope.gain.setValueAtTime(.0001, startAt);
  envelope.gain.linearRampToValueAtTime(peak, startAt + Math.min(.004, duration / 5));
  envelope.gain.exponentialRampToValueAtTime(.0001, startAt + duration);
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(djEffectsGainNode);
  source.start(startAt);
  source.stop(startAt + duration + .01);
}

function createClapEffect() {
  [0, .028, .056].forEach((delay, index) => {
    createNoiseBurst(.14, "bandpass", 1500, .42 / (index + 1), delay, 1.8);
  });
}

function createSnareEffect() {
  createNoiseBurst(.22, "highpass", 900, .48, 0, 2.2);
  createEffectTone(190, 110, .16, "triangle", 0, false, .24);
}

function createHiHatEffect() {
  createNoiseBurst(.075, "highpass", 7200, .38, 0, 4.2);
}

async function playDjEffect(effect) {
  const savedAdmin = localStorage.getItem("dj-live-offline-admin") === "true";
  if (!isAdmin && !savedAdmin) throw new Error("Os efeitos estão disponíveis apenas no painel dos DJs.");
  ensureAudioGraph();
  await audioContext.resume();
  const definitions = {
    horn: createHornEffect,
    siren: () => createEffectTone(510, 940, 1.05, "triangle", 0, true, .42),
    laser: () => createEffectTone(1150, 130, .38, "sawtooth", 0, false, .42),
    kick: createKickEffect,
    clap: createClapEffect,
    snare: createSnareEffect,
    hihat: createHiHatEffect,
    scratch: () => createEffectTone(720, 95, .34, "sawtooth", 0, true, .52)
  };
  if (!definitions[effect]) throw new Error("Efeito de mesa desconhecido.");
  definitions[effect]();
}

function closeHostConnections() {
  hostPeers.forEach(({ connection }) => connection.close());
  hostPeers.clear();
}

function closeViewerConnection() {
  if (viewerPeer) viewerPeer.connection.close();
  viewerPeer = null;
  viewerPeerId = null;
  pendingViewerCandidates = [];
  remoteStream = null;
  $("#viewerVideo").srcObject = null;
  $("#viewerVideo").hidden = true;
  $("#viewerAudio").pause();
  $("#viewerAudio").srcObject = null;
  $("#viewerAudio").hidden = true;
  updateLiveListenerControls();
  if (djLive) streamPlaceholder.hidden = false;
}

async function requestLiveConnection(hostId) {
  if (!hostId || hostingLive || wasRemovedFromLive
    || isSameAccountLiveHost()
    || viewerPeerId === hostId) return;
  if (viewerPeerId && viewerPeerId !== hostId) closeViewerConnection();
  viewerPeerId = hostId;
  setMessage(roomNotice, "Conectando à mesa DJ…");
  try {
    await sendRoomSignal({ type: "join", from: localPeerId, to: hostId });
  } catch (error) {
    if (viewerPeerId === hostId) viewerPeerId = null;
    throw error;
  }
}

async function createHostPeer(viewerId) {
  if (hostPeers.has(viewerId)) return;
  ensureAudioGraph();
  const connection = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
  });
  const peer = { connection, pendingCandidates: [] };
  hostPeers.set(viewerId, peer);
  mixDestination.stream.getAudioTracks().forEach((track) => {
    if ("contentHint" in track) track.contentHint = "music";
    connection.addTrack(track, mixDestination.stream);
  });
  connection.onicecandidate = (event) => {
    if (event.candidate) {
      sendRoomSignal({
        type: "ice",
        from: localPeerId,
        to: viewerId,
        candidate: event.candidate.toJSON()
      }).catch((error) => reportError(error, roomNotice, "Falha ao enviar conexão"));
    }
  };
  connection.onconnectionstatechange = () => {
    if (connection.connectionState === "connected") {
      setMessage(roomNotice, "Você está ao vivo. O som da mesa está a chegar aos espectadores.", "success");
    }
    if (["failed", "closed"].includes(connection.connectionState)) hostPeers.delete(viewerId);
  };
  const offer = await connection.createOffer();
  await connection.setLocalDescription(offer);
  const trackState = currentTrackState();
  await sendRoomSignal({
    type: "offer",
    from: localPeerId,
    to: viewerId,
    trackTitle: trackState.title,
    trackDeck: trackState.deck,
    trackPlaying: trackState.playing,
    trackAutoDj: trackState.autoDj,
    trackDjName: trackState.djName,
    artworkUrl: trackState.artworkUrl,
    description: connection.localDescription.toJSON()
  });
}

function renderRemoteMedia() {
  if (!remoteStream) return;
  const hasVideo = remoteStream.getVideoTracks().some((track) => track.readyState === "live");
  const video = $("#viewerVideo");
  const audio = $("#viewerAudio");
  const volume = Number($("#liveListenerVolume").value);
  if (hasVideo) {
    audio.pause();
    audio.srcObject = null;
    audio.hidden = true;
    video.srcObject = remoteStream;
    video.hidden = false;
    video.volume = volume;
    streamPlaceholder.hidden = true;
    video.play().then(() => {
      updateLiveListenerControls();
    }).catch(() => {
      setMessage(roomNotice, "A transmissão chegou. Use o botão «Ouvir ao vivo» para começar a ouvir.");
      updateLiveListenerControls();
    });
  } else {
    video.pause();
    video.srcObject = null;
    video.hidden = true;
    audio.srcObject = remoteStream;
    audio.hidden = false;
    audio.volume = volume;
    streamPlaceholder.hidden = false;
    $("#stageMessage").textContent = "A mesa está ligada. Use os controlos abaixo para ouvir.";
    audio.play().then(() => {
      setMessage(roomNotice, "Ligado à mesa DJ.", "success");
      updateLiveListenerControls();
    }).catch(() => {
      setMessage(roomNotice, "A transmissão chegou. Use o botão «Ouvir ao vivo» para começar a ouvir.");
      updateLiveListenerControls();
    });
  }
}

async function handleRoomSignal(payload) {
  if (!payload || payload.from === localPeerId) return;
  const localHost = hostingLive;
  if (payload.type === "track-state" && !localHost && payload.from === activeHostPeerId) {
    liveDjName = payload.djName || liveDjName;
    activeHostPlaylistOwnerId = payload.playlistOwnerId || activeHostUserId || "";
    renderLiveState(djLive, liveDjName);
    renderNowPlaying(payload.title, payload.deck, payload.playing, payload.autoDj === true, liveDjName, payload.artworkUrl || "");
    loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
    return;
  }
  if (payload.type === "live-state" && !localHost) {
    if (payload.live && wasRemovedFromLive) return;
    if (!payload.live) wasRemovedFromLive = false;
    djLive = Boolean(payload.live);
    activeHostPeerId = payload.live ? payload.hostId || payload.from : null;
    activeHostUserId = payload.live ? payload.hostUserId || null : null;
    activeHostPlaylistOwnerId = payload.live
      ? payload.playlistOwnerId || activeHostUserId || ""
      : "";
    if (payload.title) renderLiveTitle(payload.title);
    liveDjName = payload.djName || liveDjName;
    renderLiveState(djLive, liveDjName);
    if (payload.trackTitle) renderNowPlaying(payload.trackTitle, payload.trackDeck, payload.trackPlaying, payload.trackAutoDj === true, liveDjName, payload.artworkUrl || "");
    if (djLive) {
      loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
      if (isSameAccountLiveHost()) {
        closeViewerConnection();
        setMessage(roomNotice, "Esta conta está a transmitir. O som da mesa já é reproduzido localmente.", "success");
      } else {
        await requestLiveConnection(activeHostPeerId);
      }
    } else {
      loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
      closeViewerConnection();
      setMessage(roomNotice, "Os DJs terminaram a live.");
    }
    return;
  }
  if (!localHost && payload.type === "remove-viewer"
    && payload.to === localPeerId && payload.from === activeHostPeerId) {
    wasRemovedFromLive = true;
    closeViewerConnection();
    setMessage(roomNotice, "Foste retirado desta transmissão. Você pode voltar a ouvir numa próxima transmissão.");
    return;
  }
  if (localHost && payload.type === "join" && payload.to === localPeerId) {
    const presenceKey = getPresenceKeyForPeer(payload.from);
    if (presenceKey && (blockedAudienceKeys.has(presenceKey) || bannedUserIds.has(presenceKey))) return;
    await createHostPeer(payload.from);
    return;
  }
  if (localHost && payload.type === "answer" && payload.to === localPeerId) {
    const peer = hostPeers.get(payload.from);
    if (!peer) return;
    await peer.connection.setRemoteDescription(payload.description);
    for (const candidate of peer.pendingCandidates.splice(0)) {
      await peer.connection.addIceCandidate(candidate);
    }
    return;
  }
  if (localHost && payload.type === "ice" && payload.to === localPeerId) {
    const peer = hostPeers.get(payload.from);
    if (!peer) return;
    if (peer.connection.remoteDescription) await peer.connection.addIceCandidate(payload.candidate);
    else peer.pendingCandidates.push(payload.candidate);
    return;
  }
  if (!localHost && isSameAccountLiveHost() && payload.to === localPeerId) {
    closeViewerConnection();
    return;
  }
  if (localHost || payload.to !== localPeerId) return;

  if (payload.type === "offer") {
    if (viewerPeer && viewerPeerId !== payload.from) closeViewerConnection();
    viewerPeerId = payload.from;
    if (!viewerPeer) {
      const connection = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
      });
      viewerPeer = { connection, pendingCandidates: [] };
      remoteStream = new MediaStream();
      connection.ontrack = (event) => {
        if ("playoutDelayHint" in event.receiver) event.receiver.playoutDelayHint = .15;
        const incomingTracks = event.streams[0] ? event.streams[0].getTracks() : [event.track];
        incomingTracks.forEach((track) => {
          if (!remoteStream.getTracks().some((existing) => existing.id === track.id)) remoteStream.addTrack(track);
          track.addEventListener("ended", renderRemoteMedia, { once: true });
        });
        renderRemoteMedia();
      };
      connection.onicecandidate = (event) => {
        if (event.candidate) {
          sendRoomSignal({
            type: "ice",
            from: localPeerId,
            to: viewerPeerId,
            candidate: event.candidate.toJSON()
          }).catch((error) => reportError(error, roomNotice, "Falha ao responder à live"));
        }
      };
      connection.onconnectionstatechange = () => {
        if (connection.connectionState === "failed") {
          setMessage(roomNotice, "A conexão caiu. Tentando conectar novamente…", "error");
          closeViewerConnection();
          if (djLive && activeHostPeerId) {
            window.setTimeout(() => {
              requestLiveConnection(activeHostPeerId).catch((error) => reportError(error, roomNotice, "Não foi possível voltar à live"));
            }, 1200);
          }
        }
      };
    }
    const connection = viewerPeer.connection;
    if (payload.trackDjName) {
      liveDjName = payload.trackDjName;
      renderLiveState(true, liveDjName);
    }
    if (payload.trackTitle) renderNowPlaying(payload.trackTitle, payload.trackDeck, payload.trackPlaying, payload.trackAutoDj === true, payload.trackDjName || liveDjName, payload.artworkUrl || "");
    await connection.setRemoteDescription(payload.description);
    for (const candidate of pendingViewerCandidates.splice(0)) {
      await connection.addIceCandidate(candidate);
    }
    const answer = await connection.createAnswer();
    await connection.setLocalDescription(answer);
    await sendRoomSignal({
      type: "answer",
      from: localPeerId,
      to: payload.from,
      description: connection.localDescription.toJSON()
    });
    return;
  }
  if (payload.type === "ice") {
    if (viewerPeer && viewerPeer.connection.remoteDescription) {
      await viewerPeer.connection.addIceCandidate(payload.candidate);
    } else {
      pendingViewerCandidates.push(payload.candidate);
    }
  }
}

async function startDjLive() {
  if (!requireRemoteAdmin()) throw new Error("Somente uma conta DJ autorizada pode iniciar a transmissão online.");
  if (djLive && !hostingLive) throw new Error("Já existe uma live ativa na sala.");
  if (!roomChannelReady) throw new Error("A sala ainda está a estabelecer conexão com o Supabase Realtime.");
  if (typeof RTCPeerConnection === "undefined") throw new Error("Este navegador não suporta WebRTC para transmitir a live.");
  ensureAudioGraph();
  await audioContext.resume().catch((error) => {
    throw getAudioPlaybackError(error);
  });
  const { error } = await client.from("live_settings").update({
    is_live: true,
    updated_by: currentUser.id,
    updated_at: new Date().toISOString()
  }).eq("id", 1);
  if (error) throw error;
  djLive = true;
  hostingLive = true;
  activeHostUserId = currentUser.id;
  closeViewerConnection();
  Object.values(audioDecks).forEach((deck) => { deck.lastOnAirTrackKey = ""; });
  wasRemovedFromLive = false;
  blockedAudienceKeys.clear();
  activeHostPeerId = localPeerId;
  liveDjName = getActiveDjName();
  updateMicrophoneState();
  renderLiveState(true, liveDjName);
  const trackState = currentTrackState();
  const hasMicrophone = Boolean(microphoneStream && !microphoneMuted);
  renderNowPlaying(trackState.title, trackState.deck, trackState.playing, trackState.autoDj, trackState.djName, trackState.artworkUrl);
  logDeckPlayback(trackState.deck);
  $("#autoDjStatus").textContent = trackState.title === "Nenhuma faixa"
    ? hasMicrophone ? "Ao vivo com microfone" : "Ao vivo sem música · ative o microfone ou inicie o Auto DJ"
    : `Ao vivo: ${trackState.title}`;
  await updateRoomPresence();
  let signalingError = null;
  try {
    await sendRoomSignal({
      type: "live-state",
      from: localPeerId,
      hostId: localPeerId,
      hostUserId: currentUser.id,
      live: true,
      title: $("#streamTitle").textContent,
      trackTitle: trackState.title,
      trackDeck: trackState.deck,
      trackPlaying: trackState.playing,
      trackAutoDj: trackState.autoDj,
      artworkUrl: trackState.artworkUrl,
      djName: trackState.djName,
      playlistOwnerId: selectedPlaylistOwnerId
    });
  } catch (error) {
    signalingError = error;
  }
  await logAdminAction("Entrou ao vivo", { title: $("#streamTitle").textContent });
  if (signalingError) {
    reportError(signalingError, roomNotice, "Live ligada, mas o sinal ao vivo falhou");
  } else {
    setMessage(
      roomNotice,
      trackState.title === "Nenhuma faixa"
        ? hasMicrophone
          ? "Você está ao vivo com o microfone. Fale para enviar sua voz aos ouvintes."
          : "Você está ao vivo. A sala está pronta; ative o microfone ou comece uma faixa para enviar áudio."
        : "Você está ao vivo. A sala já pode receber espectadores.",
      "success"
    );
  }
}

async function stopDjLive() {
  if (!requireRemoteAdmin()) return;
  if (!hostingLive) throw new Error("Esta conta não iniciou a transmissão ativa.");
  stopEmissionRecording();
  stopMicrophone();
  djLive = false;
  hostingLive = false;
  activeHostPeerId = null;
  activeHostUserId = null;
  renderLiveState(false);
  closeHostConnections();
  blockedAudienceKeys.clear();
  let signalingError = null;
  try {
    await updateRoomPresence();
    await sendRoomSignal({ type: "live-state", from: localPeerId, hostId: localPeerId, live: false });
  } catch (error) {
    signalingError = error;
  }
  const { error } = await client.from("live_settings").update({
    is_live: false,
    updated_by: currentUser.id,
    updated_at: new Date().toISOString()
  }).eq("id", 1);
  if (error) throw error;
  await logAdminAction("Terminou a live", {});
  if (autoDj) {
    $("#autoDjStatus").textContent = `Localmente: ${currentTrackState().title} · entre ao vivo para transmitir`;
  }
  if (signalingError) {
    reportError(signalingError, roomNotice, "A live terminou, mas alguns espectadores podem demorar a desligar");
  } else {
    setMessage(roomNotice, "A transmissão terminou. O Auto DJ local pode continuar a tocar.");
  }
}

function formatChatTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function createChatMessage(message) {
  const item = document.createElement("li");
  item.className = "chat-message";
  item.dataset.messageId = String(message.id);
  const avatar = document.createElement("span");
  avatar.className = "chat-message-avatar";
  displayAvatar(avatar, message.avatar_url, (message.display_name || "?").charAt(0).toUpperCase());

  const content = document.createElement("div");
  content.className = "chat-message-content";
  const meta = document.createElement("div");
  meta.className = "chat-message-meta";
  const name = document.createElement("span");
  name.className = "chat-message-name";
  name.textContent = message.display_name || "Espectador";
  const time = document.createElement("time");
  time.className = "chat-message-time";
  time.dateTime = message.created_at || "";
  time.textContent = formatChatTime(message.created_at);
  meta.append(name, time);
  if (isAdmin && message.id) {
    const actions = document.createElement("span");
    actions.className = "chat-message-actions";
    if (message.user_id && message.user_id !== (currentUser && currentUser.id)
      && !bannedUserIds.has(message.user_id)) {
      const banButton = document.createElement("button");
      banButton.type = "button";
      banButton.className = "ban-audience-button";
      banButton.dataset.banChatUser = message.user_id;
      banButton.dataset.banChatName = message.display_name || "Espectador";
      banButton.textContent = "Bloquear";
      banButton.setAttribute("aria-label", `Bloquear a conta de ${message.display_name || "Espectador"}`);
      actions.append(banButton);
    }
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.dataset.deleteChatMessage = String(message.id);
    removeButton.textContent = "Apagar";
    removeButton.setAttribute("aria-label", `Apagar mensagem de ${name.textContent}`);
    actions.append(removeButton);
    meta.append(actions);
  }

  const text = document.createElement("p");
  text.className = "chat-message-text";
  text.textContent = message.message;
  content.append(meta, text);
  item.append(avatar, content);
  return item;
}

function appendChatMessage(message) {
  const empty = chatMessages.querySelector(".chat-empty");
  empty?.remove();
  chatMessages.append(createChatMessage(message));
  while (chatMessages.children.length > 100) chatMessages.firstElementChild.remove();
  chatMessages.scrollTop = chatMessages.scrollHeight;
  $("#chatCount").textContent = `${chatMessages.children.length} mensagens`;
}

function removeChatMessage(messageId) {
  const item = Array.from(chatMessages.querySelectorAll(".chat-message"))
    .find((message) => message.dataset.messageId === String(messageId));
  if (!item) return;
  item.remove();
  const count = chatMessages.querySelectorAll(".chat-message").length;
  if (!count) {
    const empty = document.createElement("li");
    empty.className = "chat-empty";
    empty.textContent = "Ainda não há mensagens. Seja o primeiro a escrever.";
    chatMessages.append(empty);
  }
  $("#chatCount").textContent = `${count} mensagens`;
}

async function loadChatHistory() {
  const { data, error } = await client.from("chat_messages")
    .select("id,user_id,display_name,avatar_url,message,created_at")
    .order("created_at", { ascending: false })
    .limit(80);
  if (error) throw error;
  chatMessages.replaceChildren();
  if (!data.length) {
    const empty = document.createElement("li");
    empty.className = "chat-empty";
    empty.textContent = "Ainda não há mensagens. Seja o primeiro a escrever.";
    chatMessages.append(empty);
    $("#chatCount").textContent = "0 mensagens";
    return;
  }
  data.reverse().forEach(appendChatMessage);
}

async function sendChatMessage(event) {
  event.preventDefault();
  if (isUserBanned) {
    setMessage(chatNotice, "Esta conta está bloqueada para enviar mensagens no chat.", "error");
    return;
  }
  if (!client || !currentUser || !currentProfile) {
    setMessage(chatNotice, "Entre com Google para mandar mensagens.", "error");
    return;
  }
  const message = chatInput.value.trim();
  if (!message) return;
  const { error } = await client.from("chat_messages").insert({
    user_id: currentUser.id,
    display_name: currentProfile.display_name,
    avatar_url: currentProfile.avatar_url,
    message
  });
  if (error) {
    if (error.code === "42501") {
      const { data: banned, error: banCheckError } = await client.rpc("is_current_user_banned");
      if (banCheckError) {
        reportError(banCheckError, chatNotice, "Não foi possível verificar o bloqueio");
        return;
      }
      if (banned) {
        isUserBanned = true;
        setAccount({ user: currentUser });
        return;
      }
    }
    reportError(error, chatNotice, "Mensagem não enviada");
    return;
  }
  chatInput.value = "";
}

async function submitSongRequest(event) {
  event.preventDefault();
  if (!client || !currentUser || currentUser.is_anonymous || isUserBanned || !currentProfile) {
    updateSongRequestControls();
    return;
  }
  const title = $("#songRequestTitle").value.trim();
  const note = $("#songRequestNote").value.trim();
  if (!title) return;
  const button = $("#songRequestForm").querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const { error } = await client.from("song_requests").insert({
      user_id: currentUser.id,
      requester_name: currentProfile.display_name,
      track_title: title,
      note
    });
    if (error) throw error;
    $("#songRequestForm").reset();
    updateSongRequestControls();
    setMessage($("#songRequestNotice"), "Pedido enviado aos DJs.", "success");
  } catch (error) {
    reportError(error, $("#songRequestNotice"), "Não foi possível enviar o pedido");
  } finally {
    updateSongRequestControls();
  }
}

function showRadioReaction(emoji) {
  reactionCount += 1;
  $("#radioReactionCount").textContent = `${reactionCount} reações nesta página`;
  const reaction = document.createElement("span");
  reaction.className = "radio-reaction-float";
  reaction.textContent = emoji;
  $("#radioReactionFloats").append(reaction);
  window.setTimeout(() => reaction.remove(), 2200);
}

async function sendRadioReaction(emoji) {
  const now = Date.now();
  if (now - lastReactionAt < 800) throw new Error("Aguarde um instante antes de enviar outra reação.");
  if (!liveRoomChannel || !roomChannelReady) {
    throw new Error("A sala de reações ainda não está ligada.");
  }
  const status = await liveRoomChannel.send({
    type: "broadcast",
    event: "radio-reaction",
    payload: { emoji, sent_at: Date.now() }
  });
  if (status !== "ok") throw new Error(`A reação não foi enviada (${status}).`);
  lastReactionAt = now;
  showRadioReaction(emoji);
}

async function deleteChatMessage(messageId) {
  if (!requireRemoteAdmin()) return;
  if (!await window.siteConfirm("Apagar esta mensagem do chat?", {
    title: "Apagar mensagem",
    confirmText: "Apagar",
    danger: true
  })) return;
  const { error } = await client.from("chat_messages").delete().eq("id", messageId);
  if (error) throw error;
  removeChatMessage(messageId);
  setAdminMessage("Mensagem apagada.", "success");
}

function closeLiveEmojiPanel() {
  emojiPanel.hidden = true;
  emojiToggle.setAttribute("aria-expanded", "false");
}

async function loadProfile(user) {
  const metadata = user.user_metadata || {};
  const { data, error } = await client.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw error;
  const fallbackName = metadata.full_name || metadata.name || user.email?.split("@")[0] || "Espectador";
  if (data) {
    currentProfile = data;
  } else {
    const { data: created, error: createError } = await client.from("profiles").upsert({
      id: user.id,
      display_name: fallbackName.slice(0, 32),
      avatar_url: safeImageUrl(metadata.avatar_url || metadata.picture || "") || null
    }).select("*").single();
    if (createError) throw createError;
    currentProfile = created;
  }
  $("#displayName").value = currentProfile.display_name;
  profileAvatarUrl.value = currentProfile.avatar_url || "";
  updateProfilePhotoPreview();
}

async function checkAdmin() {
  const { data, error } = await client.rpc("is_dj_admin");
  if (error) throw error;
  isAdmin = Boolean(data);
  let identityNotice = "";
  if (isAdmin) {
    const { data: username, error: usernameError } = await client.rpc("dj_current_username");
    if (usernameError && isMissingSchemaObject(usernameError, "dj_current_username")) {
      activeDjSelect.disabled = false;
      refreshCustomSelect(activeDjSelect);
      identityNotice = "Acesso autorizado. Escolha o DJ ao comando; a identificação automática precisa da migração Supabase atualizada.";
    } else {
      if (usernameError) throw usernameError;
      const persona = username === "dj_slash" ? "DJ Slash" : username === "dj_dario" ? "DJ Dario" : "";
      activeDjSelect.disabled = Boolean(persona);
      if (persona) {
        activeDjSelect.value = persona;
        liveDjName = persona;
        localStorage.setItem(activeDjStorageKey, persona);
      } else {
        activeDjSelect.disabled = false;
        identityNotice = "Esta conta ainda não tem o usuário dj_dario ou dj_slash associado; escolha o DJ ao comando.";
      }
    }
  } else {
    activeDjSelect.disabled = true;
  }
  refreshCustomSelect(activeDjSelect);
  $("#djLiveControls").hidden = !isAdmin;
  renderLiveState(djLive);
  if (isAdmin) {
    localStorage.setItem("dj-live-offline-admin", "true");
    adminPanel.hidden = false;
    if (window.location.hash === "#painel" && !window.__painelScrolled) {
      window.__painelScrolled = true;
      requestAnimationFrame(() => adminPanel.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
    setRemoteFormsDisabled(!navigator.onLine);
    await Promise.all([
      window.DjPrivateChat?.mount(client, currentUser, currentProfile),
      loadAdminData(),
      loadAdminHistory(),
      loadAdminActivity(),
      loadUserBans(),
      loadDjAdmins()
    ]);
    await loadAdminRadioTools().catch((error) => {
      reportError(error, adminNotice, "Pedidos e horários não carregaram; aplica a migração de funcionalidades públicas");
    });
    await updateRoomPresence();
    if (identityNotice) setAdminMessage(identityNotice, "error");
  } else {
    await window.DjPrivateChat?.unmount();
    adminPanel.hidden = true;
    stopMicrophone();
    setAdminMessage("Esta conta pode participar do chat, mas não tem acesso administrativo.");
    await updateRoomPresence();
  }
}

async function handleSession(session) {
  setAccount(session);
  currentProfile = null;
  isUserBanned = false;
  isAdmin = false;
  if (!session) {
    stopMicrophone();
    await window.DjPrivateChat?.unmount();
    activeDjSelect.disabled = false;
    adminPanel.hidden = true;
    $("#djLiveControls").hidden = true;
    await updateRoomPresence().catch((error) => reportError(error, connectionMessage, "Não foi possível atualizar a presença"));
    return;
  }
  try {
    await loadProfile(session.user);
    const { data: banned, error: banCheckError } = await client.rpc("is_current_user_banned");
    if (banCheckError) throw banCheckError;
    isUserBanned = Boolean(banned);
    setAccount(session);
    await checkAdmin();
    await loadChatHistory();
  } catch (error) {
    reportError(error, connectionMessage, "Falha ao carregar a sua conta");
    throw error;
  }
}

async function isAuthProviderEnabled(providerName) {
  const response = await fetch(`${config.supabaseUrl}/auth/v1/settings`, {
    headers: { apikey: config.supabaseAnonKey }
  });
  if (!response.ok) {
    throw new Error(`Não foi possível verificar os métodos de entrada no Supabase (${response.status}).`);
  }
  const settings = await response.json();
  const enabled = settings && settings.external && settings.external[providerName];
  if (typeof enabled !== "boolean") {
    throw new Error("O Supabase não devolveu o estado do método de entrada.");
  }
  return enabled;
}

async function signInWithGoogle() {
  if (!client) {
    setConnection("O início de sessão com Google está indisponível. Configura primeiro o Supabase.", "error");
    return;
  }
  if (!await isAuthProviderEnabled("google")) {
    setConnection("O início de sessão com Google está desativado no Supabase. Ative Google em Authentication → Sign In / Providers e adicione as credenciais OAuth.", "error");
    return;
  }
  const authOptions = {
    provider: "google",
    options: { redirectTo: `${window.location.origin}${window.location.pathname}` }
  };
  const { error } = currentUser && currentUser.is_anonymous
    ? await client.auth.linkIdentity(authOptions)
    : await client.auth.signInWithOAuth(authOptions);
  if (error) {
    if (error.code === "validation_failed" && error.message.toLowerCase().includes("unsupported provider")) {
      setConnection("O início de sessão com Google ainda não está ativado no Supabase. Ative Authentication → Sign In / Providers → Google e configura as credenciais OAuth.", "error");
      return;
    }
    setConnection(`Não foi possível iniciar sessão com Google: ${error.message}`, "error");
  }
}

async function signOut() {
  if (!client) return;
  if (hostingLive) {
    try {
      await stopDjLive();
    } catch (error) {
      reportError(error, roomNotice, "Termina a live antes de sair");
      return;
    }
  }
  const { error } = await client.auth.signOut();
  if (error) {
    setConnection(`Não foi possível sair da conta: ${error.message}`, "error");
    return;
  }
  currentUser = null;
  currentProfile = null;
  isAdmin = false;
  await window.DjPrivateChat?.unmount();
  adminPanel.hidden = true;
  $("#djLiveControls").hidden = true;
  setAccount(null);
  await updateRoomPresence().catch((presenceError) => reportError(presenceError, connectionMessage, "Não foi possível atualizar a presença"));
}

async function saveProfile(event) {
  event.preventDefault();
  if (!client || !currentUser) return;
  const displayName = $("#displayName").value.trim();
  if (!displayName || displayName.length > 32) {
    setProfileMessage("Escolha um nome com 1 a 32 caracteres.", "error");
    return;
  }

  try {
    const avatarLink = profileAvatarUrl.value.trim();
    let avatarUrl = avatarLink
      ? safeImageUrl(avatarLink)
      : safeImageUrl(currentUser.user_metadata
        && (currentUser.user_metadata.avatar_url || currentUser.user_metadata.picture) || "");
    if (avatarLink && !avatarUrl) throw new Error("O link da foto tem de começar por https://.");

    const photoFile = profilePhotoFile.files[0];
    if (photoFile) {
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedTypes.includes(photoFile.type) || photoFile.size > 5 * 1024 * 1024) {
        throw new Error("Escolha uma imagem PNG, JPG ou WebP com até 5 MB.");
      }
      const photoPath = `${currentUser.id}/profile-avatar`;
      const { error: uploadError } = await client.storage.from("avatars").upload(photoPath, photoFile, {
        cacheControl: "3600",
        contentType: photoFile.type,
        upsert: true
      });
      if (uploadError) throw uploadError;
      avatarUrl = `${client.storage.from("avatars").getPublicUrl(photoPath).data.publicUrl}?v=${Date.now()}`;
    }

    const { data, error } = await client.from("profiles").upsert({
      id: currentUser.id,
      display_name: displayName,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString()
    }).select("*").single();
    if (error) throw error;
    currentProfile = data;
    profilePhotoFile.value = "";
    profileAvatarUrl.value = currentProfile.avatar_url || "";
    updateProfilePhotoPreview();
    setAccount({ user: currentUser });
    await updateRoomPresence().catch((error) => {
      reportError(error, roomNotice, "Perfil guardado, mas não foi possível atualizar a lista da sala");
    });
    setProfileMessage("Perfil guardado.", "success");
  } catch (error) {
    reportError(error, profileNotice, "Não foi possível salvar o perfil");
  }
}

async function loadPublicData() {
  await Promise.all([loadStreamSettings(), loadChatHistory()]);
  await Promise.all([
    loadPublicSchedule().catch((error) => reportPublicRadioError(error, "Programação indisponível")),
    loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Próximas músicas indisponíveis")),
    loadPublicHistory().catch((error) => reportPublicRadioError(error, "Histórico público indisponível"))
  ]);
}

function reportPublicRadioError(error, prefix) {
  const migrationHint = getAdminToolsMigrationHint(error);
  if (migrationHint) {
    const status = $("#publicRadioStatus");
    status.textContent = `${prefix}. ${migrationHint}`;
    status.hidden = false;
    return;
  }
  reportError(error, roomNotice, prefix);
}

function markPublicRadioDataLoaded(section) {
  publicRadioDataLoaded.add(section);
  if (publicRadioDataLoaded.size === 3) $("#publicRadioStatus").hidden = true;
}

function renderRadioRows(container, rows, emptyMessage) {
  if (!rows.length) {
    const empty = document.createElement("li");
    empty.textContent = emptyMessage;
    container.replaceChildren(empty);
    return;
  }
  container.replaceChildren(...rows);
}

async function loadPublicSchedule() {
  const { data, error } = await client.from("dj_schedule")
    .select("id,dj_name,show_title,weekday,starts_at,ends_at")
    .order("weekday", { ascending: true })
    .order("starts_at", { ascending: true });
  if (error) throw error;
  djSchedule = data;
  const days = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
  const rows = djSchedule.map((entry) => {
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = `${days[entry.weekday]} · ${entry.show_title}`;
    const meta = document.createElement("span");
    meta.textContent = `${entry.dj_name} · ${entry.starts_at.slice(0, 5)}–${entry.ends_at.slice(0, 5)}`;
    item.append(title, meta);
    return item;
  });
  if (!rows.length) {
    ["DJ Dario", "DJ Slash"].forEach((name) => {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = name;
      const meta = document.createElement("span");
      meta.textContent = "Horários a anunciar";
      item.append(title, meta);
      rows.push(item);
    });
  }
  renderRadioRows($("#publicDjSchedule"), rows, "Horários ainda não publicados.");
  markPublicRadioDataLoaded("schedule");
}

function updatePublicUpcoming() {
  if (!publicQueue.length) {
    if (client) loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
    return;
  }
  renderUpcomingQueue();
}

async function loadPublicUpcoming() {
  if (!client) return;
  const { data, error } = await client.from("dj_playlist")
    .select("position,added_by,tracks(id,title,is_active)")
    .order("position", { ascending: true });
  if (error) throw error;
  const activeQueue = activeHostPlaylistOwnerId
    ? data.filter((entry) => !entry.added_by || entry.added_by === activeHostPlaylistOwnerId)
    : data;
  publicQueue = activeQueue.filter((entry) => entry.tracks && entry.tracks.is_active).map((entry) => entry.tracks);
  renderUpcomingQueue();
  markPublicRadioDataLoaded("upcoming");
}

function renderUpcomingQueue() {
  const currentIndex = publicQueue.findIndex((track) => track.title === currentRadioTrackTitle);
  const upcoming = currentIndex < 0
    ? publicQueue
    : [...publicQueue.slice(currentIndex + 1), ...publicQueue.slice(0, currentIndex)];
  renderRadioRows($("#publicUpcomingTracks"), upcoming.slice(0, 5).map((track) => {
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = track.title;
    item.append(title);
    return item;
  }), "Playlist ainda não disponível.");
}

async function loadPublicHistory() {
  if (!client) return;
  const { data, error } = await client.rpc("dj_public_recent_tracks");
  if (error) throw error;
  renderRadioRows($("#publicTrackHistory"), data.map((entry) => {
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = entry.track_title;
    const meta = document.createElement("span");
    meta.textContent = `${entry.dj_name || "DJ"} · ${new Date(entry.played_at).toLocaleString("pt-BR")}`;
    item.append(title, meta);
    return item;
  }), "Ainda não há músicas registadas.");
  markPublicRadioDataLoaded("history");
}

function subscribeToProfileChanges() {
  if (!client || !currentUser || currentUser.is_anonymous) return;
  const userId = currentUser.id;
  profileChangesChannel = client.channel(`dj-profile-${userId}`)
    .on("postgres_changes", {
      event: "UPDATE",
      schema: "public",
      table: "profiles",
      filter: `id=eq.${userId}`
    }, (payload) => {
      if (!currentUser || currentUser.id !== userId || payload.new.id !== userId) return;
      currentProfile = payload.new;
      $("#displayName").value = currentProfile.display_name;
      profileAvatarUrl.value = currentProfile.avatar_url || "";
      updateProfilePhotoPreview();
      setAccount({ user: currentUser });
      updateRoomPresence().catch((error) => {
        reportError(error, roomNotice, "Perfil atualizado, mas não foi possível atualizar a presença");
      });
    })
    .subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        reportError(new Error(status), profileNotice, "Não foi possível sincronizar o perfil entre separadores");
      }
    });
}

async function replaceProfileSubscription(previousUserId) {
  const nextUserId = currentUser && !currentUser.is_anonymous ? currentUser.id : "";
  if (previousUserId === nextUserId) return;
  if (profileChangesChannel) {
    const channel = profileChangesChannel;
    profileChangesChannel = null;
    const status = await client.removeChannel(channel);
    if (status !== "ok") throw new Error(`Não foi possível atualizar o canal do perfil (${status}).`);
  }
  subscribeToProfileChanges();
}

function subscribeToChanges() {
  client.channel("live-chat-changes")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => {
      appendChatMessage(payload.new);
    })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages" }, (payload) => {
      removeChatMessage(payload.old.id);
    })
    .subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setMessage(chatNotice, `Chat em tempo real indisponível (${status}).`, "error");
      }
    });

  client.channel("live-public-settings")
    .on("postgres_changes", { event: "*", schema: "public", table: "live_settings" }, (payload) => {
      const settings = payload.new;
      if (settings && settings.id === 1) {
        renderLiveTitle(settings.title);
        renderAnnouncement(settings.announcement);
        $("#announcementInput").value = settings.announcement || "";
      }
    })
    .subscribe();

  client.channel("live-playlist-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "dj_playlist" }, () => {
      loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
      if (isAdmin) loadAdminData().catch((error) => reportError(error, adminNotice, "Não foi possível atualizar a playlist"));
    })
    .subscribe();

  client.channel("dj-radio-admin-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "dj_schedule" }, () => {
      loadPublicSchedule().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a programação"));
      if (isAdmin) loadAdminRadioTools().catch((error) => reportError(error, adminNotice, "Não foi possível atualizar a programação DJ"));
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "song_requests" }, () => {
      if (isAdmin) loadAdminRadioTools().catch((error) => reportError(error, adminNotice, "Não foi possível atualizar os pedidos"));
    })
    .subscribe();

  client.channel("dj-ban-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "user_bans" }, () => {
      if (isAdmin) loadUserBans().catch((error) => reportError(error, adminNotice, "Não foi possível atualizar os bloqueios"));
    })
    .subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setConnection(`Atualiza a migração de moderação do Supabase para usar os bloqueios (${status}).`, "error");
      }
    });

  subscribeToLiveRoom();
}

function renderAudience(state) {
  const viewersByIdentity = new Map();
  Object.entries(state).forEach(([key, group]) => {
    const member = group
      .filter((entry) => entry.role !== "dj" && !entry.is_admin)
      .sort((first, second) => new Date(second.joined_at) - new Date(first.joined_at))[0];
    if (!member) return;

    const identity = member.is_authenticated && member.user_id
      ? `account:${member.user_id}`
      : `guest:${key}`;
    const existing = viewersByIdentity.get(identity);
    if (!existing) {
      viewersByIdentity.set(identity, { keys: [key], member });
      return;
    }

    existing.keys.push(key);
    if (new Date(member.joined_at) > new Date(existing.member.joined_at)) {
      existing.member = member;
    }
  });
  const viewers = [...viewersByIdentity.values()];
  $("#viewerCount").textContent = String(viewers.length);
  $("#audienceCount").textContent = String(viewers.length);
  $("#statAudience").textContent = String(viewers.length);
  if (!isAdmin) return;

  if (!viewers.length) {
    const empty = document.createElement("li");
    empty.className = "audience-empty";
    empty.textContent = "Ninguém está ligado neste momento.";
    audienceList.replaceChildren(empty);
    return;
  }

  audienceList.replaceChildren(...viewers.map(({ keys, member }) => {
    const item = document.createElement("li");
    item.className = "audience-member";
    const avatar = document.createElement("span");
    avatar.className = "audience-avatar";
    const name = member.is_authenticated
      ? member.display_name || "Espectador"
      : "Visitante sem conta";
    displayAvatar(avatar, member.is_authenticated ? member.avatar_url : "", name.charAt(0).toUpperCase());
    const details = document.createElement("span");
    details.className = "audience-member-name";
    const label = document.createElement("span");
    label.textContent = name;
    const kind = document.createElement("span");
    kind.className = "audience-member-type";
    kind.textContent = keys.some((presenceKey) => blockedAudienceKeys.has(presenceKey))
      ? "Retirado desta transmissão"
      : member.is_authenticated && bannedUserIds.has(member.user_id)
        ? "Conta bloqueada"
        : member.is_authenticated ? "Conta ligada" : "Sem sessão";
    details.append(label, kind);
    item.append(avatar, details);
    if (!member.is_admin) {
      const actions = document.createElement("span");
      actions.className = "audience-actions";
      if (member.is_authenticated && member.user_id && !bannedUserIds.has(member.user_id)) {
        const banButton = document.createElement("button");
        banButton.type = "button";
        banButton.className = "ban-audience-button";
        banButton.dataset.banAudienceUser = member.user_id;
        banButton.dataset.banAudienceName = name;
        banButton.textContent = "Bloquear";
        banButton.setAttribute("aria-label", `Bloquear a conta de ${name}`);
        actions.append(banButton);
      }
      if (hostingLive) {
        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.dataset.removeAudience = keys.join("|");
        removeButton.textContent = "Remover";
        removeButton.setAttribute("aria-label", `Remover ${name} desta transmissão`);
        actions.append(removeButton);
      }
      if (actions.children.length) item.append(actions);
    }
    return item;
  }));
}

function getPresenceKeyForPeer(peerId) {
  if (!liveRoomChannel || !peerId) return "";
  const entry = Object.entries(liveRoomChannel.presenceState())
    .find(([, members]) => members.some((member) => member.peer_id === peerId));
  return entry ? entry[0] : "";
}

function kickAudienceKey(key, report = true) {
  if (!key || !liveRoomChannel) return;
  const state = liveRoomChannel.presenceState();
  const keys = new Set(String(key).split("|").filter(Boolean));
  const selectedMembers = [...keys].flatMap((presenceKey) => state[presenceKey] || []);
  const accountIds = new Set(selectedMembers
    .filter((member) => member.is_authenticated && member.user_id)
    .map((member) => member.user_id));
  if (accountIds.size) {
    Object.entries(state).forEach(([presenceKey, members]) => {
      if (members.some((member) => accountIds.has(member.user_id))) keys.add(presenceKey);
    });
  }

  keys.forEach((presenceKey) => {
    blockedAudienceKeys.add(presenceKey);
    const members = state[presenceKey] || [];
    members.forEach((member) => {
      if (!member.peer_id) return;
      const peer = hostPeers.get(member.peer_id);
      if (peer) {
        peer.connection.close();
        hostPeers.delete(member.peer_id);
      }
      if (hostingLive) {
        sendRoomSignal({
          type: "remove-viewer",
          from: localPeerId,
          to: member.peer_id
        }).catch((error) => reportError(error, adminNotice, "Não foi possível remover o espectador"));
      }
    });
  });
  if (report) renderAudience(liveRoomChannel.presenceState());
}

async function removeAudience(key) {
  if (!requireRemoteAdmin()) return;
  if (!hostingLive) {
    setAdminMessage("Só o DJ que está a transmitir pode remover alguém da transmissão atual.", "error");
    return;
  }
  if (!await window.siteConfirm("Remover este espectador da transmissão atual?", {
    title: "Remover espectador",
    confirmText: "Remover",
    danger: true
  })) return;
  kickAudienceKey(key);
  setAdminMessage("Espectador removido da transmissão atual.", "success");
}

function subscribeToLiveRoom() {
  liveRoomChannel = client.channel("dj-live-room", {
    config: { presence: { key: getAudiencePresenceKey() } }
  });
  liveRoomChannel
    .on("broadcast", { event: "signal" }, ({ payload }) => {
      roomSignalQueue = roomSignalQueue
        .then(() => handleRoomSignal(payload))
        .catch((error) => reportError(error, roomNotice, "Falha na conexão com o vivo"));
    })
    .on("broadcast", { event: "radio-reaction" }, ({ payload }) => {
      if (payload && ["🔥", "❤️", "🎶"].includes(payload.emoji)) showRadioReaction(payload.emoji);
    })
    .on("presence", { event: "sync" }, () => {
      const state = liveRoomChannel.presenceState();
      renderAudience(state);
      const members = Object.values(state).flat();
      if (hostingLive) return;
      const host = members.find((member) => member.role === "dj" && member.live && member.peer_id);
      if (host) {
        const hostDjName = typeof host.dj_name === "string" ? host.dj_name.trim() : "";
        liveDjName = hostDjName || host.display_name || "DJ Dario";
        const previousPlaylistOwnerId = activeHostPlaylistOwnerId;
        activeHostPeerId = host.peer_id;
        activeHostUserId = host.user_id || null;
        activeHostPlaylistOwnerId = host.playlist_owner_id || activeHostUserId || "";
        if (previousPlaylistOwnerId !== activeHostPlaylistOwnerId) {
          loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
        }
        if (currentUser && activeHostUserId === currentUser.id) {
          djLive = true;
          closeViewerConnection();
          renderLiveState(true);
          setMessage(roomNotice, "Esta conta está a transmitir noutro separador. O som da mesa já é reproduzido localmente.", "success");
          return;
        }
        if (wasRemovedFromLive) {
          djLive = true;
          renderLiveState(true);
          setMessage(roomNotice, "Foste retirado desta transmissão. Você pode voltar a ouvir numa próxima transmissão.");
          return;
        }
        if (!djLive) {
          djLive = true;
        }
        renderLiveState(true, liveDjName);
        requestLiveConnection(host.peer_id).catch((error) => reportError(error, roomNotice, "Não foi possível conectar à live"));
      } else {
        wasRemovedFromLive = false;
        const hadActivePlaylist = Boolean(activeHostPlaylistOwnerId);
        activeHostUserId = null;
        activeHostPlaylistOwnerId = "";
        activeHostPeerId = null;
        if (hadActivePlaylist) {
          loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
        }
        if (djLive) {
          djLive = false;
          renderLiveState(false);
          closeViewerConnection();
        }
      }
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        roomChannelReady = true;
        try {
          await updateRoomPresence();
          if (hostingLive) {
            await sendRoomSignal({
              type: "live-state",
              from: localPeerId,
              hostId: localPeerId,
              hostUserId: currentUser && currentUser.id || null,
              live: true,
              djName: getActiveDjName(),
              playlistOwnerId: selectedPlaylistOwnerId
            });
          }
        } catch (error) {
          reportError(error, connectionMessage, "A sala ao vivo não está pronta");
        }
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        roomChannelReady = false;
        setConnection(`Sala ao vivo indisponível (${status}). Verifica o Realtime do Supabase.`, "error");
      }
    });
}

async function handleAuthStateChange(session) {
  const previousKey = getAudiencePresenceKey();
  const previousProfileUserId = currentUser && !currentUser.is_anonymous ? currentUser.id : "";
  await handleSession(session);
  await replaceProfileSubscription(previousProfileUserId);
  const nextKey = getAudiencePresenceKey();
  if (previousKey !== nextKey && liveRoomChannel) {
    const oldChannel = liveRoomChannel;
    liveRoomChannel = null;
    roomChannelReady = false;
    const status = await client.removeChannel(oldChannel);
    if (status !== "ok") throw new Error(`Não foi possível atualizar a identidade na sala (${status}).`);
    subscribeToLiveRoom();
  } else {
    await updateRoomPresence();
  }
}

function populateDeckSelects() {
  Object.entries(audioDecks).forEach(([deckName, { select }]) => {
    const currentValue = select.value;
    select.replaceChildren(new Option("Escolha uma faixa", ""));
    tracks.forEach((track) => select.add(new Option(track.title, track.id)));
    if (tracks.some((track) => track.id === currentValue)) select.value = currentValue;
    renderDeckTrackPicker(deckName);
  });
}

function renderDeckTrackPicker(deckName) {
  const deck = audioDecks[deckName];
  const search = $(`#deck${deckName}FilterSearch`);
  const list = $(`#deck${deckName}OptionsList`);
  const label = $(`#deck${deckName}SelectLabel`);
  const query = search.value.trim().toLocaleLowerCase();
  const selectedTrack = tracks.find((track) => track.id === deck.select.value);
  label.textContent = selectedTrack ? selectedTrack.title : "Escolha uma faixa";
  list.replaceChildren();

  const visibleTracks = tracks.filter((track) => track.title.toLocaleLowerCase().includes(query));
  if (!visibleTracks.length) {
    const empty = document.createElement("p");
    empty.className = "deck-track-empty";
    empty.textContent = tracks.length ? "Nenhuma faixa encontrada." : "Ainda não há faixas na biblioteca.";
    list.append(empty);
    return;
  }

  visibleTracks.forEach((track) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "deck-track-option";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(track.id === deck.select.value));
    option.textContent = track.title;
    option.addEventListener("click", () => {
      closeDeckTrackPicker(deckName, true);
      setDeckTrack(deckName, track)
        .then(() => setAdminMessage(`“${track.title}” carregada no Deck ${deckName}.`, "success"))
        .catch((error) => reportError(error, adminNotice, `Não foi possível carregar o Deck ${deckName}`));
    });
    list.append(option);
  });
}

function closeDeckTrackPicker(deckName, returnFocus = false) {
  const button = $(`#deck${deckName}SelectButton`);
  const menu = $(`#deck${deckName}Options`);
  button.setAttribute("aria-expanded", "false");
  menu.hidden = true;
  if (returnFocus) button.focus();
}

function wireDeckTrackPicker(deckName) {
  const button = $(`#deck${deckName}SelectButton`);
  const menu = $(`#deck${deckName}Options`);
  const search = $(`#deck${deckName}FilterSearch`);
  button.addEventListener("click", () => {
    const opening = menu.hidden;
    document.querySelectorAll(".deck-track-picker-menu").forEach((pickerMenu) => { pickerMenu.hidden = true; });
    document.querySelectorAll(".deck-track-picker-trigger").forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
    menu.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) {
      search.value = "";
      renderDeckTrackPicker(deckName);
      search.focus();
    }
  });
  search.addEventListener("input", () => renderDeckTrackPicker(deckName));
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeDeckTrackPicker(deckName, true);
    }
  });
}

function getOtherDjName() {
  return getActiveDjName() === "DJ Dario" ? "DJ Slash" : "DJ Dario";
}

function getOtherPlaylistOwnerId() {
  const entry = playlistEntries.find((item) => item.added_by && item.added_by !== currentUser?.id);
  return entry ? entry.added_by : "";
}

function getPlaylistViewName(view = selectedPlaylistView) {
  return view === "mine" ? getActiveDjName() : getOtherDjName();
}

function syncSelectedPlaylist() {
  if (!currentUser || !playlistOwnerSelect) return;
  const otherDjName = getOtherDjName();
  playlistOwnerSelect.options[0].textContent = `Minha playlist · ${getActiveDjName()}`;
  playlistOwnerSelect.options[1].textContent = `Playlist de ${otherDjName}`;
  playlistOwnerSelect.value = selectedPlaylistView;
  refreshCustomSelect(playlistOwnerSelect);
  selectedPlaylistOwnerId = selectedPlaylistView === "mine"
    ? currentUser.id
    : getOtherPlaylistOwnerId();
  playlist = playlistEntries
    .filter((entry) => !entry.added_by || (
      selectedPlaylistView === "mine"
        ? entry.added_by === currentUser.id
        : entry.added_by !== currentUser.id
    ))
    .sort((first, second) => first.position - second.position);
  $("#playlistHeading").textContent = `Playlist do ${getPlaylistViewName()}`;
  $("#playlistOwnerHint").textContent = selectedPlaylistView === "mine"
    ? "Sua playlist fica privada para edição. As faixas da biblioteca podem ser adicionadas à sua lista."
    : "Você pode ver e tocar esta playlist. Só o DJ dono da lista pode alterar a ordem ou remover faixas.";
  populateDeckSelects();
  renderLibrary();
  renderPlaylist();
  rememberPlaylist();
}

function createTrackItem(track, { canAdd = false, inPlaylist = false } = {}) {
  const item = document.createElement("li");
  item.className = "track-item";

  const artwork = document.createElement("span");
  artwork.className = "track-item-artwork";
  const artworkUrl = safeImageUrl(track.artwork_url || "");
  if (artworkUrl) {
    const image = document.createElement("img");
    image.src = artworkUrl;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      artwork.replaceChildren(document.createTextNode("♪"));
      artwork.classList.add("is-placeholder");
    }, { once: true });
    artwork.append(image);
  } else {
    artwork.classList.add("is-placeholder");
    artwork.textContent = "♪";
  }

  const copy = document.createElement("span");
  copy.className = "track-item-copy";
  const title = document.createElement("strong");
  title.className = "track-item-title";
  title.textContent = track.title;
  const metadata = document.createElement("small");
  metadata.className = "track-item-meta";
  const uploader = track.created_by && currentUser && track.created_by === currentUser.id
    ? "Enviada por você"
    : "Biblioteca partilhada";
  metadata.textContent = [
    uploader,
    track.bpm ? `${track.bpm} BPM` : "",
    formatAudioTime(track.duration_seconds)
  ].filter(Boolean).join(" · ");
  copy.append(title, metadata);
  item.append(artwork, copy);

  const actions = document.createElement("div");
  actions.className = "track-item-actions";
  if (canAdd) {
    const alreadyAdded = playlistEntries.some((entry) => (
      entry.added_by === currentUser?.id && entry.tracks.id === track.id
    ));
    const addButton = makeActionButton(
      alreadyAdded ? "Na playlist" : "+ Playlist",
      () => addToPlaylist(track),
      alreadyAdded ? `${track.title} já está na sua playlist` : `Adicionar ${track.title} à sua playlist`
    );
    addButton.classList.add("track-add-button");
    addButton.disabled = alreadyAdded;
    actions.append(
      addButton,
      makeActionButton("Baixar", () => downloadTrackToDevice(track), `Baixar ${track.title} para este dispositivo`),
      makeActionButton("Offline", () => cacheTrack(track), `Guardar ${track.title} para o Auto DJ offline`),
      makeActionButton("Editar", () => beginTrackEdit(track), `Editar dados de ${track.title}`),
      makeActionButton("Arquivar", () => archiveTrack(track), `Arquivar ${track.title} da biblioteca`)
    );
  }
  if (inPlaylist) {
    actions.append(makeActionButton("Deck A", () => setDeckTrack("A", track), "Carregar no Deck A"));
    actions.append(makeActionButton("Deck B", () => setDeckTrack("B", track), "Carregar no Deck B"));
  }
  if (actions.children.length) item.append(actions);
  return item;
}

function beginTrackEdit(track) {
  $("#uploadPanel").open = true;
  $("#trackEditId").value = track.id;
  $("#trackTitleInput").value = track.title;
  $("#trackBpmInput").value = track.bpm || "";
  $("#trackArtworkInput").value = track.artwork_url || "";
  $("#trackFileInput").required = false;
  $("#saveTrackButton").textContent = "Salvar alterações";
  $("#cancelTrackEditButton").hidden = false;
  $("#trackTitleInput").focus({ preventScroll: true });
  $("#uploadForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetTrackEditor() {
  $("#uploadForm").reset();
  $("#trackEditId").value = "";
  $("#trackFileInput").required = true;
  $("#saveTrackButton").textContent = "Enviar música";
  $("#cancelTrackEditButton").hidden = true;
  trackDropZone.querySelector("span").textContent = "Escolha áudio para salvar na biblioteca partilhada";
  $("#uploadPanel").open = false;
}

function makeActionButton(label, action, ariaLabel) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", ariaLabel);
  button.addEventListener("click", () => {
    Promise.resolve(action()).catch((error) => reportError(error, adminNotice, `${label} falhou`));
  });
  return button;
}

function renderEmptyList(container, text) {
  const item = document.createElement("li");
  item.className = "track-list-empty";
  item.textContent = text;
  container.replaceChildren(item);
}

function renderLibrary() {
  const query = trackSearchInput.value.trim().toLocaleLowerCase("pt-BR");
  const ownerFilter = trackOwnerFilter.value;
  const visibleTracks = tracks.filter((track) => {
    const matchesText = !query || track.title.toLocaleLowerCase("pt-BR").includes(query);
    const isMine = Boolean(currentUser && track.created_by === currentUser.id);
    const matchesOwner = ownerFilter === "all"
      || (ownerFilter === "mine" ? isMine : !isMine);
    return matchesText && matchesOwner;
  });
  if (!visibleTracks.length) {
    renderEmptyList(
      trackLibrary,
      tracks.length
        ? "Nenhuma música corresponde a essa pesquisa."
        : "Ainda não há músicas. Envie um áudio do computador ou celular para a biblioteca."
    );
    return;
  }
  const canManage = Boolean(client && currentUser && isAdmin && navigator.onLine);
  trackLibrary.replaceChildren(...visibleTracks.map((track) => createTrackItem(track, { canAdd: canManage })));
}

function renderPlaylist() {
  const restartButton = $("#restartPlaylistButton");
  if (restartButton) restartButton.disabled = playlist.length === 0;
  const playlistTrackCount = $("#playlistTrackCount");
  const playlistTotalDuration = $("#playlistTotalDuration");
  const playlistHeroArt = $("#playlistHeroArt");
  const playlistNowPlaying = $("#playlistNowPlaying");
  const totalDuration = playlist.reduce((total, entry) => {
    const duration = Number(entry.tracks.duration_seconds);
    return total + (Number.isFinite(duration) && duration > 0 ? duration : 0);
  }, 0);
  playlistTrackCount.textContent = `${playlist.length} ${playlist.length === 1 ? "faixa" : "faixas"}`;
  playlistTotalDuration.textContent = `${formatAudioTime(totalDuration)} no total`;

  const playingDeck = ["A", "B"].find((deckName) => (
    !audioDecks[deckName].audio.paused
    && !audioDecks[deckName].audio.ended
    && audioDecks[deckName].track
  ));
  const playingTrack = playingDeck ? audioDecks[playingDeck].track : null;
  playlistNowPlaying.textContent = playingTrack
    ? `${hostingLive ? "NO AR" : "TOCANDO"} · DECK ${playingDeck} · ${playingTrack.title}`
    : "Nenhuma música tocando";
  playlistNowPlaying.classList.toggle("is-live", Boolean(hostingLive && playingTrack));

  const heroArtworkUrl = playlist.length ? safeImageUrl(playlist[0].tracks.artwork_url || "") : "";
  playlistHeroArt.replaceChildren();
  playlistHeroArt.classList.toggle("is-placeholder", !heroArtworkUrl);
  if (heroArtworkUrl) {
    const image = document.createElement("img");
    image.src = heroArtworkUrl;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      playlistHeroArt.replaceChildren(document.createTextNode("♫"));
      playlistHeroArt.classList.add("is-placeholder");
    }, { once: true });
    playlistHeroArt.append(image);
  } else {
    playlistHeroArt.textContent = "♫";
  }

  const query = playlistSearchInput.value.trim().toLocaleLowerCase("pt-BR");
  const visiblePlaylist = playlist
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => !query || entry.tracks.title.toLocaleLowerCase("pt-BR").includes(query));
  if (!visiblePlaylist.length) {
    const row = document.createElement("tr");
    row.className = "playlist-row";
    const cell = document.createElement("td");
    cell.className = "playlist-empty";
    cell.colSpan = 3;
    cell.textContent = playlist.length
      ? "Nenhuma música corresponde a essa pesquisa."
      : selectedPlaylistView === "mine"
      ? "Sua playlist está vazia. Adicione uma faixa da biblioteca para começar."
      : `A playlist do ${getOtherDjName()} ainda não tem faixas.`;
    row.append(cell);
    playlistList.replaceChildren(row);
    return;
  }
  playlistList.replaceChildren(...visiblePlaylist.map(({ entry, index }) => {
    const track = entry.tracks;
    const row = document.createElement("tr");
    row.className = "playlist-row";

    const numberCell = document.createElement("td");
    numberCell.className = "playlist-index";
    numberCell.textContent = String(index + 1).padStart(2, "0");
    row.append(numberCell);

    const titleCell = document.createElement("td");
    titleCell.className = "playlist-title-cell";
    const artwork = document.createElement("span");
    artwork.className = "playlist-track-artwork";
    const artworkUrl = safeImageUrl(track.artwork_url || "");
    if (artworkUrl) {
      const image = document.createElement("img");
      image.src = artworkUrl;
      image.alt = "";
      image.loading = "lazy";
      image.addEventListener("error", () => {
        artwork.replaceChildren(document.createTextNode("♫"));
        artwork.classList.add("is-placeholder");
      }, { once: true });
      artwork.append(image);
    } else {
      artwork.classList.add("is-placeholder");
      artwork.textContent = "♫";
    }

    const copy = document.createElement("span");
    copy.className = "playlist-track-copy";
    const title = document.createElement("strong");
    title.className = "playlist-track-title";
    title.textContent = track.title;
    copy.append(title);
    const owner = document.createElement("span");
    owner.className = "playlist-track-owner";
    owner.textContent = entry.added_by
      ? entry.added_by === currentUser?.id ? "Adicionada por você" : `Playlist de ${getOtherDjName()}`
      : "Faixa da lista antiga";
    copy.append(owner);
    const metadata = document.createElement("span");
    metadata.className = "playlist-track-meta";
    metadata.textContent = [
      track.bpm ? `${track.bpm} BPM` : "",
      formatAudioTime(track.duration_seconds)
    ].filter(Boolean).join(" · ");
    if (metadata.textContent) copy.append(metadata);
    const playingDeck = ["A", "B"].find((deckName) => (
      !audioDecks[deckName].audio.paused
      && !audioDecks[deckName].audio.ended
      && audioDecks[deckName].track?.id === track.id
    ));
    if (playingDeck) {
      row.classList.add("is-playing");
      const state = document.createElement("span");
      state.className = "playlist-track-state";
      state.textContent = hostingLive ? `NO AR · DECK ${playingDeck}` : `A TOCAR · DECK ${playingDeck}`;
      copy.append(state);
    }
    titleCell.append(artwork, copy);
    row.append(titleCell);

    const actionsCell = document.createElement("td");
    actionsCell.className = "playlist-actions-cell";
    const actions = document.createElement("div");
    actions.className = "playlist-actions";
    actions.append(
      makeActionButton("Deck A", () => setDeckTrack("A", track), `Carregar ${track.title} no Deck A`),
      makeActionButton("Deck B", () => setDeckTrack("B", track), `Carregar ${track.title} no Deck B`),
      makeActionButton("Baixar", () => downloadTrackToDevice(track), `Baixar ${track.title} para este dispositivo`)
    );
    if (client && currentUser && isAdmin && navigator.onLine && entry.added_by === currentUser.id) {
      const moveUpButton = makeActionButton("Subir", () => movePlaylistEntry(track.id, -1), `Subir ${track.title} na playlist`);
      moveUpButton.disabled = index === 0;
      const moveDownButton = makeActionButton("Descer", () => movePlaylistEntry(track.id, 1), `Descer ${track.title} na playlist`);
      moveDownButton.disabled = index === playlist.length - 1;
      actions.append(moveUpButton, moveDownButton);
      actions.append(makeActionButton("Tirar", () => removeFromPlaylist(track), `Tirar ${track.title} da playlist`));
    }
    actionsCell.append(actions);
    row.append(actionsCell);
    return row;
  }));
}

async function loadAdminData() {
  if (!client || !isAdmin) return;
  let [trackResult, playlistResult] = await Promise.all([
    client.from("tracks").select("id,title,object_path,duration_seconds,is_active,created_at,created_by,bpm,artwork_url").eq("is_active", true).order("created_at", { ascending: false }),
    client.from("dj_playlist").select("id,position,added_by,tracks(id,title,object_path,duration_seconds,is_active,bpm,artwork_url)").order("position", { ascending: true })
  ]);
  const missingRadioMetadata = [trackResult.error, playlistResult.error].some((error) => (
    error && (isMissingSchemaObject(error, "bpm") || isMissingSchemaObject(error, "artwork_url"))
  ));
  if (missingRadioMetadata) {
    [trackResult, playlistResult] = await Promise.all([
      client.from("tracks").select("id,title,object_path,duration_seconds,is_active,created_at,created_by").eq("is_active", true).order("created_at", { ascending: false }),
      client.from("dj_playlist").select("id,position,added_by,tracks(id,title,object_path,duration_seconds,is_active)").order("position", { ascending: true })
    ]);
    setAdminMessage("A biblioteca carregou sem BPM/capas. Aplica a migração 20261212195000_public_radio_features.sql para ativar os metadados.", "error");
  }
  if (trackResult.error) throw trackResult.error;
  if (playlistResult.error) throw playlistResult.error;
  tracks = trackResult.data.map((track) => ({ bpm: null, artwork_url: null, ...track }));
  playlistEntries = playlistResult.data
    .filter((entry) => entry.tracks && entry.tracks.is_active)
    .map((entry) => ({
      ...entry,
      tracks: { bpm: null, artwork_url: null, ...entry.tracks }
    }));
  syncSelectedPlaylist();
}

function formatHistoryDetails(details) {
  if (!details || typeof details !== "object" || Array.isArray(details)) return "";
  const labels = {
    title: "Título",
    announcement: "Aviso",
    track_title: "Música",
    file_name: "Arquivo",
    bytes: "Tamanho",
    bpm: "BPM",
    show_title: "Programa",
    weekday: "Dia",
    starts_at: "Início",
    ends_at: "Fim",
    start_time: "Início",
    end_time: "Fim",
    selected_dj: "DJ selecionado",
    username: "Usuário",
    email: "E-mail",
    reason: "Motivo",
    duration: "Duração",
    direction: "Ordem"
  };
  const hiddenKeys = new Set([
    "dj_name", "artwork_url", "played_at", "actor_id", "track_id",
    "schedule_id", "request_id", "user_id", "ban_id"
  ]);
  const durationLabels = {
    "1_hour": "1 hora",
    "24_hours": "24 horas",
    "7_days": "7 dias",
    permanent: "Permanente"
  };

  return Object.entries(details)
    .filter(([key, value]) => !hiddenKeys.has(key) && value !== null && value !== "")
    .map(([key, value]) => {
      let formattedValue = Array.isArray(value)
        ? value.join(", ")
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);
      if (key === "bytes" && Number.isFinite(Number(value))) {
        const bytes = Number(value);
        formattedValue = bytes >= 1024 * 1024
          ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.ceil(bytes / 1024)} KB`;
      } else if (key === "duration" && durationLabels[value]) {
        formattedValue = durationLabels[value];
      } else if (key === "direction" && value === "up") {
        formattedValue = "para cima";
      } else if (key === "direction" && value === "down") {
        formattedValue = "para baixo";
      }
      if (formattedValue.length > 180) formattedValue = `${formattedValue.slice(0, 177)}...`;
      const label = labels[key] || key.replace(/_/g, " ");
      return `${label}: ${formattedValue}`;
    })
    .join(" · ");
}

async function loadAdminHistory() {
  if (!client || !isAdmin) return;
  const [adminResult, playbackResult] = await Promise.all([
    client.from("admin_logs").select("action,details,created_at").order("created_at", { ascending: false }).limit(30),
    client.from("playback_logs").select("track_title,played_at,dj_name").order("played_at", { ascending: false }).limit(30)
  ]);
  if (adminResult.error) throw adminResult.error;
  let playbackRows;
  let legacyPlaybackSchema = false;
  if (playbackResult.error && isMissingSchemaObject(playbackResult.error, "dj_name")) {
    const legacyResult = await client.from("playback_logs")
      .select("track_title,played_at")
      .order("played_at", { ascending: false })
      .limit(30);
    if (legacyResult.error) throw legacyResult.error;
    playbackRows = legacyResult.data;
    legacyPlaybackSchema = true;
  } else {
    if (playbackResult.error) throw playbackResult.error;
    playbackRows = playbackResult.data;
  }
  const offlineLogs = await getOfflinePlaybackLogs();
  const legacyRowsAlreadyLogged = (entry) => legacyPlaybackSchema && adminResult.data.some((log) => (
    log.action === `Tocou: ${entry.track_title}`
      && Math.abs(new Date(log.details && log.details.played_at || log.created_at) - new Date(entry.played_at)) < 10000
  ));
  const rows = [
    ...adminResult.data.map((entry) => ({
      label: entry.action,
      djName: entry.details && entry.details.dj_name,
      details: entry.details,
      at: entry.created_at
    })),
    ...playbackRows.filter((entry) => !legacyRowsAlreadyLogged(entry)).map((entry) => ({
      label: `Tocou: ${entry.track_title}`,
      djName: entry.dj_name,
      details: {},
      at: entry.played_at
    })),
    ...offlineLogs.map((entry) => ({
      label: `Tocou offline: ${entry.track_title}`,
      djName: entry.dj_name,
      details: {},
      at: entry.played_at
    }))
  ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 50);
  if (!rows.length) {
    renderEmptyList(adminHistory, "As ações administrativas e músicas tocadas aparecerão aqui.");
    if (legacyPlaybackSchema) {
      setAdminMessage("Histórico antigo carregado. Executa o schema.sql atualizado para salvar o DJ em novas reproduções.", "error");
    }
    return;
  }
  adminHistory.replaceChildren(...rows.map((entry) => {
    const item = document.createElement("li");
    item.className = "history-item";
    const title = document.createElement("strong");
    title.textContent = `${entry.djName || "DJ não registado"} · ${entry.label}`;
    const details = { ...(entry.details || {}) };
    delete details.dj_name;
    const formattedDetails = formatHistoryDetails(details);
    const time = document.createElement("time");
    time.dateTime = entry.at;
    time.textContent = formatChatTime(entry.at);
    time.title = new Date(entry.at).toLocaleString("pt-BR");
    item.append(title, time);
    if (formattedDetails) {
      const detail = document.createElement("span");
      detail.className = "history-item-detail";
      detail.textContent = formattedDetails;
      item.append(detail);
    }
    return item;
  }));
  if (legacyPlaybackSchema) {
    setAdminMessage("Histórico antigo carregado. Executa o schema.sql atualizado para salvar o DJ em novas reproduções.", "error");
  }
}

function renderActivityChart(rows) {
  const maximum = Math.max(1, ...rows.flatMap((row) => [
    Number(row.message_count),
    Number(row.track_count)
  ]));
  $("#activityChart").replaceChildren(...rows.map((row) => {
    const day = document.createElement("div");
    day.className = "activity-day";
    const bars = document.createElement("div");
    bars.className = "activity-bars";
    const messageBar = document.createElement("span");
    messageBar.className = "activity-bar messages";
    messageBar.style.height = `${Math.max(2, Number(row.message_count) / maximum * 100)}%`;
    messageBar.title = `${row.message_count} mensagens`;
    const trackBar = document.createElement("span");
    trackBar.className = "activity-bar tracks";
    trackBar.style.height = `${Math.max(2, Number(row.track_count) / maximum * 100)}%`;
    trackBar.title = `${row.track_count} faixas`;
    bars.append(messageBar, trackBar);
    const label = document.createElement("span");
    label.className = "activity-day-label";
    label.textContent = new Date(`${row.activity_date}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short" });
    day.append(bars, label);
    return day;
  }));
}

async function loadAdminActivity() {
  if (!client || !isAdmin) return;
  const { data, error } = await client.rpc("dj_activity_last_week");
  if (error) throw error;
  const messageTotal = data.reduce((total, row) => total + Number(row.message_count), 0);
  const trackTotal = data.reduce((total, row) => total + Number(row.track_count), 0);
  $("#statMessages").textContent = String(messageTotal);
  $("#statTracks").textContent = String(trackTotal);
  renderActivityChart(data);
}

function renderActiveBans(bans) {
  if (!bans.length) {
    const empty = document.createElement("li");
    empty.className = "admin-list-empty";
    empty.textContent = "Não há contas bloqueadas.";
    activeBansList.replaceChildren(empty);
    return;
  }

  activeBansList.replaceChildren(...bans.map((ban) => {
    const item = document.createElement("li");
    item.className = "admin-list-item";
    const info = document.createElement("span");
    const expiry = ban.expires_at
      ? `Até ${new Date(ban.expires_at).toLocaleString("pt-BR")}`
      : "Permanente";
    info.textContent = ban.display_name || "Conta Google";
    const metadata = document.createElement("small");
    metadata.textContent = `${ban.reason} · ${expiry}`;
    info.append(metadata);
    const undo = document.createElement("button");
    undo.type = "button";
    undo.dataset.unbanId = String(ban.id);
    undo.textContent = "Desbloquear";
    item.append(info, undo);
    return item;
  }));
}

async function loadUserBans() {
  if (!client || !isAdmin) return;
  const { data: bans, error } = await client.from("user_bans")
    .select("id,user_id,reason,expires_at,created_at,revoked_at")
    .is("revoked_at", null)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const now = Date.now();
  const activeBans = bans.filter((ban) => !ban.expires_at || new Date(ban.expires_at).getTime() > now);
  const userIds = [...new Set(activeBans.map((ban) => ban.user_id))];
  let profilesById = new Map();
  if (userIds.length) {
    const { data: profiles, error: profileError } = await client.from("profiles")
      .select("id,display_name").in("id", userIds);
    if (profileError) throw profileError;
    profilesById = new Map(profiles.map((profile) => [profile.id, profile.display_name]));
  }
  const bansForDisplay = activeBans.map((ban) => ({
    ...ban,
    display_name: profilesById.get(ban.user_id) || "Conta Google"
  }));
  const previousBans = bannedUserIds;
  bannedUserIds = new Set(activeBans.map((ban) => ban.user_id));
  previousBans.forEach((userId) => {
    if (!bannedUserIds.has(userId)) blockedAudienceKeys.delete(userId);
  });
  window.clearTimeout(banRefreshTimer);
  const nextExpiry = activeBans
    .map((ban) => ban.expires_at ? new Date(ban.expires_at).getTime() : Infinity)
    .filter((expiry) => Number.isFinite(expiry) && expiry > now)
    .sort((first, second) => first - second)[0];
  if (nextExpiry) {
    banRefreshTimer = window.setTimeout(() => {
      loadUserBans().catch((error) => reportError(error, adminNotice, "Não foi possível atualizar os bloqueios"));
    }, Math.min(nextExpiry - now + 1000, 2147483647));
  }
  renderActiveBans(bansForDisplay);
  if (hostingLive) {
    bannedUserIds.forEach((userId) => kickAudienceKey(userId, false));
  }
  if (liveRoomChannel) renderAudience(liveRoomChannel.presenceState());
}

async function loadDjAdmins() {
  if (!client || !isAdmin) return;
  const { data, error } = await client.from("dj_admins")
    .select("email,username").order("email", { ascending: true });
  if (error) throw error;
  const signedInEmail = (currentUser && currentUser.email || "").toLowerCase();
  djAdminList.replaceChildren(...data.map((admin) => {
    const item = document.createElement("li");
    item.className = "admin-list-item";
    const identity = document.createElement("span");
    identity.textContent = admin.email;
    const username = document.createElement("small");
    username.textContent = admin.username || "Sem nome de usuário";
    identity.append(username);
    const edit = document.createElement("button");
    edit.type = "button";
    edit.dataset.editDjAdmin = admin.email;
    edit.dataset.currentDjUsername = admin.username || "";
    edit.textContent = "Editar usuário";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.removeDjAdmin = admin.email;
    remove.textContent = "Revogar";
    remove.disabled = admin.email.toLowerCase() === signedInEmail;
    remove.title = remove.disabled ? "Não você pode revogar a conta que está nesta sessão." : "Revogar acesso DJ";
    item.append(identity, edit, remove);
    return item;
  }));
  if (!data.length) {
    const empty = document.createElement("li");
    empty.className = "admin-list-empty";
    empty.textContent = "Não há contas DJ autorizadas.";
    djAdminList.append(empty);
  }
}

function renderAdminSchedule() {
  const days = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
  if (!djSchedule.length) {
    renderEmptyList($("#adminScheduleList"), "Ainda não há horários publicados.");
    return;
  }
  $("#adminScheduleList").replaceChildren(...djSchedule.map((entry) => {
    const item = document.createElement("li");
    item.className = "admin-list-item";
    const label = document.createElement("span");
    label.textContent = `${days[entry.weekday]} · ${entry.starts_at.slice(0, 5)}–${entry.ends_at.slice(0, 5)} · ${entry.dj_name} · ${entry.show_title}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.removeSchedule = String(entry.id);
    remove.textContent = "Remover";
    item.append(label, remove);
    return item;
  }));
}

function renderAdminSongRequests() {
  if (!songRequests.length) {
    renderEmptyList($("#adminSongRequests"), "Ainda não há pedidos musicais.");
    return;
  }
  $("#adminSongRequests").replaceChildren(...songRequests.map((request) => {
    const item = document.createElement("li");
    item.className = "admin-list-item";
    const info = document.createElement("span");
    info.textContent = `${request.track_title} · ${request.requester_name} · ${request.status}`;
    if (request.note) {
      const note = document.createElement("small");
      note.textContent = request.note;
      info.append(note);
    }
    item.append(info);
    if (request.status === "pending") {
      ["approved", "rejected"].forEach((status) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.requestId = String(request.id);
        button.dataset.requestStatus = status;
        button.textContent = status === "approved" ? "Aceitar" : "Recusar";
        item.append(button);
      });
    }
    return item;
  }));
}

async function loadAdminRadioTools() {
  if (!client || !isAdmin) return;
  const [scheduleResult, requestResult] = await Promise.all([
    client.from("dj_schedule").select("id,dj_name,show_title,weekday,starts_at,ends_at")
      .order("weekday", { ascending: true }).order("starts_at", { ascending: true }),
    client.from("song_requests").select("id,requester_name,track_title,note,status,created_at")
      .order("created_at", { ascending: false }).limit(50)
  ]);
  if (scheduleResult.error) throw scheduleResult.error;
  if (requestResult.error) throw requestResult.error;
  djSchedule = scheduleResult.data;
  songRequests = requestResult.data;
  renderAdminSchedule();
  renderAdminSongRequests();
  const scheduleRows = djSchedule.map((entry) => {
    const days = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = `${days[entry.weekday]} · ${entry.show_title}`;
    const meta = document.createElement("span");
    meta.textContent = `${entry.dj_name} · ${entry.starts_at.slice(0, 5)}–${entry.ends_at.slice(0, 5)}`;
    item.append(title, meta);
    return item;
  });
  if (!scheduleRows.length) {
    ["DJ Dario", "DJ Slash"].forEach((name) => {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = name;
      const meta = document.createElement("span");
      meta.textContent = "Horários a anunciar";
      item.append(title, meta);
      scheduleRows.push(item);
    });
  }
  renderRadioRows($("#publicDjSchedule"), scheduleRows, "Horários ainda não publicados.");
}

async function saveDjSchedule(event) {
  event.preventDefault();
  if (!requireRemoteAdmin()) return;
  const showTitle = $("#scheduleShowTitle").value.trim();
  const startsAt = $("#scheduleStart").value;
  const endsAt = $("#scheduleEnd").value;
  if (!showTitle || !startsAt || !endsAt || startsAt >= endsAt) {
    throw new Error("Preenche o programa e escolha um horário final posterior ao inicial.");
  }
  const entry = {
    show_title: showTitle,
    dj_name: $("#scheduleDj").value,
    weekday: Number($("#scheduleWeekday").value),
    starts_at: startsAt,
    ends_at: endsAt
  };
  const { error } = await client.from("dj_schedule").insert(entry);
  if (error) throw error;
  $("#djScheduleForm").reset();
  await Promise.all([loadAdminRadioTools(), logAdminAction("Publicou um horário DJ", entry)]);
  setAdminMessage("Horário publicado na página da rádio.", "success");
}

async function removeDjSchedule(id) {
  if (!requireRemoteAdmin()) return;
  const { error } = await client.from("dj_schedule").delete().eq("id", Number(id));
  if (error) throw error;
  await Promise.all([loadAdminRadioTools(), logAdminAction("Removeu um horário DJ", { schedule_id: Number(id) })]);
}

async function updateSongRequestStatus(id, status) {
  if (!requireRemoteAdmin()) return;
  if (!["approved", "rejected"].includes(status)) throw new Error("Estado de pedido inválido.");
  const { error } = await client.from("song_requests").update({ status }).eq("id", Number(id));
  if (error) throw error;
  await Promise.all([
    loadAdminRadioTools(),
    logAdminAction(status === "approved" ? "Aceitou um pedido musical" : "Recusou um pedido musical", { request_id: Number(id) })
  ]);
}

function renderBanForm(userId, name) {
  $("#banTargetUserId").value = userId;
  $("#banTargetName").textContent = `Bloquear a conta de ${name}`;
  $("#banReason").value = "";
  $("#banDuration").value = "24_hours";
  refreshCustomSelect($("#banDuration"));
  $("#audienceBanForm").hidden = false;
  $("#banReason").focus();
}

async function saveUserBan(event) {
  event.preventDefault();
  if (!requireRemoteAdmin()) return;
  const userId = $("#banTargetUserId").value;
  const reason = $("#banReason").value.trim();
  const duration = $("#banDuration").value;
  if (!reason || reason.length > 500) {
    setAdminMessage("Indica um motivo de até 500 caracteres para o bloqueio.", "error");
    return;
  }
  const { error } = await client.rpc("dj_set_user_ban", {
    p_user_id: userId,
    p_reason: reason,
    p_duration: duration
  });
  if (error) throw error;
  $("#audienceBanForm").hidden = true;
  await Promise.all([
    loadUserBans(),
    logAdminAction("Bloqueou uma conta", { user_id: userId, reason, duration })
  ]);
  await loadChatHistory();
  setAdminMessage("Conta bloqueada para o chat; a conexão ativa à transmissão foi removida quando possível.", "success");
}

async function revokeUserBan(banId) {
  if (!requireRemoteAdmin()) return;
  const { error } = await client.rpc("dj_revoke_user_ban", { p_ban_id: Number(banId) });
  if (error) throw error;
  await Promise.all([
    loadUserBans(),
    logAdminAction("Desbloqueou uma conta", { ban_id: Number(banId) })
  ]);
  await loadChatHistory();
  setAdminMessage("Bloqueio revogado.", "success");
}

async function addDjAdmin(event) {
  event.preventDefault();
  if (!requireRemoteAdmin()) return;
  const email = $("#djAdminEmail").value.trim().toLowerCase();
  const username = $("#djAdminUsername").value.trim().toLowerCase();
  if (!/^[a-z0-9_]{2,32}$/.test(username)) {
    setAdminMessage("O usuário DJ deve ter 2 a 32 letras, números ou sublinhados.", "error");
    return;
  }
  const { error } = await client.from("dj_admins").insert({ email, username });
  if (error) throw error;
  $("#djAdminForm").reset();
  await Promise.all([
    loadDjAdmins(),
    logAdminAction("Autorizou uma conta DJ", { username })
  ]);
  setAdminMessage("Conta DJ autorizada.", "success");
}

async function revokeDjAdmin(email) {
  if (!requireRemoteAdmin()) return;
  if (!await window.siteConfirm(`Revogar o acesso DJ de ${email}?`, {
    title: "Revogar acesso DJ",
    confirmText: "Revogar acesso",
    danger: true
  })) return;
  const { error } = await client.from("dj_admins").delete().eq("email", email);
  if (error) throw error;
  await Promise.all([
    loadDjAdmins(),
    logAdminAction("Revogou uma conta DJ", { email })
  ]);
  setAdminMessage("Acesso DJ revogado.", "success");
}

async function editDjAdmin(email, currentUsername) {
  if (!requireRemoteAdmin()) return;
  const username = await window.sitePrompt("Introduz o novo usuário DJ (2 a 32 letras, números ou _).", currentUsername, {
    title: "Editar usuário DJ",
    inputLabel: "Novo usuário DJ"
  });
  if (username === null) return;
  const normalizedUsername = username.trim().toLowerCase();
  if (!/^[a-z0-9_]{2,32}$/.test(normalizedUsername)) {
    throw new Error("O usuário deve ter 2 a 32 letras, números ou sublinhados.");
  }
  const { error } = await client.from("dj_admins")
    .update({ username: normalizedUsername })
    .eq("email", email);
  if (error) throw error;
  await Promise.all([
    loadDjAdmins(),
    logAdminAction("Alterou o usuário de uma conta DJ", { email, username: normalizedUsername })
  ]);
  setAdminMessage("Usuário DJ atualizado.", "success");
}

async function logAdminAction(action, details) {
  if (!requireRemoteAdmin()) return;
  const { error } = await client.from("admin_logs").insert({
    actor_id: currentUser.id,
    action,
    details: {
      ...details,
      dj_name: getActiveDjName()
    }
  });
  if (error) throw error;
  await loadAdminHistory();
}

function getAudioMimeType(file) {
  if (file.type && file.type.startsWith("audio/")) return file.type;
  if (file.type && file.type !== "application/octet-stream") return "";
  const extension = file.name.split(".").pop().toLowerCase();
  const mimeTypes = {
    aac: "audio/aac",
    aif: "audio/aiff",
    aiff: "audio/aiff",
    flac: "audio/flac",
    m4a: "audio/mp4",
    mp3: "audio/mpeg",
    oga: "audio/ogg",
    ogg: "audio/ogg",
    opus: "audio/ogg",
    wav: "audio/wav",
    weba: "audio/webm",
    webm: "audio/webm"
  };
  return mimeTypes[extension] || "";
}

async function loadLocalAudioFile(deckName, file) {
  if (!getAudioMimeType(file)) {
    throw new Error("Escolha um áudio MP3, WAV, M4A, AAC, OGG ou FLAC.");
  }
  if (autoDj) stopAutoDj();
  const title = file.name.replace(/\.[^.]+$/, "") || file.name;
  await setDeckTrack(deckName, { title, localFile: file });
  setAdminMessage(`“${title}” carregada apenas neste dispositivo no Deck ${deckName}.`, "success");
}

async function saveTrack(event) {
  event.preventDefault();
  if (!requireRemoteAdmin()) return;
  const editId = $("#trackEditId").value;
  const titleInput = $("#trackTitleInput").value.trim();
  const bpmInput = $("#trackBpmInput").value.trim();
  const bpm = bpmInput ? Number(bpmInput) : null;
  const artworkInput = $("#trackArtworkInput").value.trim();
  const artworkUrl = artworkInput ? safeImageUrl(artworkInput) : null;
  if (!titleInput) {
    setMessage($("#uploadNotice"), "Indica o título da faixa.", "error");
    return;
  }
  if (bpm !== null && (!Number.isFinite(bpm) || bpm < 40 || bpm > 240)) {
    setMessage($("#uploadNotice"), "O BPM deve ficar entre 40 e 240.", "error");
    return;
  }
  if (artworkInput && !artworkUrl) {
    setMessage($("#uploadNotice"), "A capa precisa de um link HTTPS válido.", "error");
    return;
  }
  if (editId) {
    const updatedTrack = { title: titleInput.slice(0, 120), bpm, artwork_url: artworkUrl };
    let metadataSaved = true;
    let { error } = await client.from("tracks").update(updatedTrack).eq("id", editId);
    if (error && (isMissingSchemaObject(error, "bpm") || isMissingSchemaObject(error, "artwork_url"))) {
      const fallbackResult = await client.from("tracks").update({ title: updatedTrack.title }).eq("id", editId);
      error = fallbackResult.error;
      if (!error) metadataSaved = false;
    }
    if (error) {
      reportError(error, $("#uploadNotice"), "Não foi possível atualizar a faixa");
      return;
    }
    await logAdminAction("Editou dados de uma faixa", { track_id: editId, title: updatedTrack.title, bpm, artwork_url: artworkUrl });
    await loadAdminData();
    resetTrackEditor();
    setMessage($("#uploadNotice"), metadataSaved
      ? "Dados da faixa atualizados."
      : "Título atualizado; aplica a migração de funcionalidades públicas para salvar BPM e capa.",
    metadataSaved ? "success" : "error");
    return;
  }
  const file = $("#trackFileInput").files[0];
  if (!file) {
    setMessage($("#uploadNotice"), "Escolha um arquivo de áudio.", "error");
    return;
  }
  const contentType = getAudioMimeType(file);
  if (!contentType || file.size > 100 * 1024 * 1024) {
    setMessage($("#uploadNotice"), "Escolha um áudio MP3, WAV, M4A, AAC, OGG ou FLAC com até 100 MB.", "error");
    return;
  }
  const title = (titleInput || file.name.replace(/\.[^.]+$/, "")).slice(0, 120);
  const safeFileName = file.name.replace(/[^\w.-]+/g, "_");
  const path = `${currentUser.id}/${crypto.randomUUID()}-${safeFileName}`;
  setMessage($("#uploadNotice"), "Enviando a música para a biblioteca…");
  try {
    const { error: uploadError } = await client.storage.from("tracks").upload(path, file, {
      contentType,
      upsert: false
    });
    if (uploadError) throw uploadError;
    let { error: insertError } = await client.from("tracks").insert({
      title,
      object_path: path,
      created_by: currentUser.id,
      bpm,
      artwork_url: artworkUrl
    });
    let metadataSaved = true;
    if (insertError && (isMissingSchemaObject(insertError, "bpm") || isMissingSchemaObject(insertError, "artwork_url"))) {
      metadataSaved = false;
      const fallbackResult = await client.from("tracks").insert({
        title,
        object_path: path,
        created_by: currentUser.id
      });
      insertError = fallbackResult.error;
    }
    if (insertError) {
      await client.storage.from("tracks").remove([path]);
      throw insertError;
    }
    await logAdminAction("Enviou uma música", { title, file_name: file.name, bytes: file.size });
    await loadAdminData();
    resetTrackEditor();
    setMessage(
      $("#uploadNotice"),
      metadataSaved
        ? "Música enviada com BPM e capa para a biblioteca."
        : "Música enviada, mas o BPM e a capa não foram guardados. Aplica a migração de funcionalidades públicas.",
      metadataSaved ? "success" : "error"
    );
  } catch (error) {
    reportError(error, $("#uploadNotice"), "Não foi possível enviar a música");
  }
}

async function addToPlaylist(track) {
  if (!requireRemoteAdmin()) return;
  const alreadyAdded = playlistEntries.some((entry) => (
    entry.added_by === currentUser.id && entry.tracks.id === track.id
  ));
  if (alreadyAdded) {
    setAdminMessage("Essa música já está na sua playlist.", "info");
    return;
  }
  const nextPosition = playlistEntries.reduce((max, entry) => Math.max(max, entry.position), -1) + 1;
  const { error } = await client.from("dj_playlist").insert({
    track_id: track.id,
    position: nextPosition,
    added_by: currentUser.id
  });
  if (error) throw error;
  await logAdminAction("Adicionou faixa à playlist", { title: track.title });
  selectedPlaylistView = "mine";
  localStorage.setItem("dj-live-playlist-view", selectedPlaylistView);
  await loadAdminData();
}

async function removeFromPlaylist(track) {
  if (!requireRemoteAdmin()) return;
  const entry = playlist.find((item) => item.tracks.id === track.id && item.added_by === currentUser.id);
  if (!entry) return;
  const { error } = await client.from("dj_playlist").delete().eq("id", entry.id);
  if (error) throw error;
  await logAdminAction("Removeu faixa da playlist", { title: track.title });
  await loadAdminData();
}

async function movePlaylistEntry(trackId, direction) {
  if (!requireRemoteAdmin()) return;
  const index = playlist.findIndex((entry) => entry.tracks.id === trackId);
  const targetIndex = index + direction;
  if (index < 0 || targetIndex < 0 || targetIndex >= playlist.length) return;
  const moving = playlist[index];
  const target = playlist[targetIndex];
  if (moving.added_by !== currentUser.id || target.added_by !== currentUser.id) return;
  const movingPosition = moving.position;
  const targetPosition = target.position;
  const temporaryPosition = Math.max(...playlistEntries.map((entry) => entry.position), -1) + 1;
  let movingTemporarily = false;
  let targetMoved = false;
  const updatePosition = async (entry, position) => {
    const { error } = await client.from("dj_playlist").update({ position }).eq("id", entry.id);
    if (error) throw error;
  };
  try {
    await updatePosition(moving, temporaryPosition);
    movingTemporarily = true;
    await updatePosition(target, movingPosition);
    targetMoved = true;
    await updatePosition(moving, targetPosition);
  } catch (error) {
    try {
      if (targetMoved) await updatePosition(target, targetPosition);
      if (movingTemporarily) await updatePosition(moving, movingPosition);
    } catch (rollbackError) {
      throw new Error(`Falha ao reordenar a playlist (${error.message}) e ao repor a ordem anterior (${rollbackError.message}).`);
    }
    throw error;
  }
  try {
    await logAdminAction("Reordenou a playlist", { title: moving.tracks.title, direction });
  } catch (error) {
    setAdminMessage(`A ordem foi guardada, mas a ação não ficou registada: ${error.message}`, "error");
  }
  await loadAdminData();
}

async function archiveTrack(track) {
  if (!requireRemoteAdmin()) return;
  const { error: playlistError } = await client.from("dj_playlist").delete().eq("track_id", track.id);
  if (playlistError) throw playlistError;
  const { error } = await client.from("tracks").update({ is_active: false }).eq("id", track.id);
  if (error) throw error;
  await logAdminAction("Arquivou música", { title: track.title });
  await loadAdminData();
}

async function getTrackSource(track) {
  const cached = await getOfflineTrack(track.id);
  if (!navigator.onLine) {
    if (!cached) throw new Error(`“${track.title}” não foi descarregada para este dispositivo.`);
    return URL.createObjectURL(cached.blob);
  }
  if (!client || !isAdmin) {
    if (cached) return URL.createObjectURL(cached.blob);
    throw new Error("A faixa não está guardada offline e o painel está sem conexão.");
  }
  const { data, error } = await client.storage.from("tracks").createSignedUrl(track.object_path, 3600);
  if (error) {
    if (cached) return URL.createObjectURL(cached.blob);
    throw error;
  }
  return data.signedUrl;
}

async function cacheTrack(track) {
  if (!requireRemoteAdmin()) return;
  setAdminMessage(`Baixando “${track.title}” para este navegador…`);
  try {
    const source = await getTrackSource(track);
    const response = await fetch(source);
    if (!response.ok) throw new Error(`Falha ao descarregar o áudio (HTTP ${response.status}).`);
    const blob = await response.blob();
    if (!blob.type.startsWith("audio/")) throw new Error("O arquivo descarregado não foi reconhecido como áudio.");
    await saveOfflineTrack({
      id: track.id,
      title: track.title,
      object_path: track.object_path,
      duration_seconds: track.duration_seconds,
      bpm: track.bpm,
      artwork_url: track.artwork_url,
      blob,
      saved_at: new Date().toISOString()
    });
    setAdminMessage(`“${track.title}” guardada neste navegador para o Auto DJ offline.`, "success");
  } catch (error) {
    reportError(error, adminNotice, "Não foi possível descarregar para uso offline");
  }
}

function getTrackDownloadName(track) {
  const title = track.title
    .replace(/[\u0000-\u001f<>:"/\\|?*]/g, "-")
    .trim()
    .replace(/[. ]+$/g, "") || "musica";
  const storedName = track.object_path.split("/").pop() || "";
  const extension = storedName.match(/\.([a-z0-9]{2,8})$/i)?.[1] || "mp3";
  return `${title}.${extension}`;
}

async function downloadTrackToDevice(track) {
  if (!requireRemoteAdmin()) return;
  const fileName = getTrackDownloadName(track);
  try {
    const { data, error } = await client.storage
      .from("tracks")
      .createSignedUrl(track.object_path, 3600, { download: fileName });
    if (error) throw error;
    const downloadLink = document.createElement("a");
    downloadLink.href = data.signedUrl;
    downloadLink.download = fileName;
    downloadLink.rel = "noopener noreferrer";
    downloadLink.hidden = true;
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    setAdminMessage(`Download de “${track.title}” iniciado.`, "success");
  } catch (error) {
    reportError(error, adminNotice, "Não foi possível descarregar a música");
  }
}

function getDeckMetaStorageKey(deck) {
  const identity = deck.track && deck.track.id || deck.track && `local:${deck.track.title}`;
  return identity ? `dj-live-performance:${identity}` : "";
}

function readDeckMeta(deck) {
  const key = getDeckMetaStorageKey(deck);
  if (!key) return {};
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "{}");
    return stored && typeof stored === "object" ? stored : {};
  } catch (error) {
    reportError(error, adminNotice, "Não foi possível ler os CUE guardados");
    return {};
  }
}

function saveDeckMeta(deck) {
  const key = getDeckMetaStorageKey(deck);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify({
      bpm: Number(deck.bpm.value),
      hotCues: deck.hotCues,
      pitchRange: deck.pitchRange,
      eq: {
        high: Number(deck.eq.high.value),
        mid: Number(deck.eq.mid.value),
        low: Number(deck.eq.low.value)
      },
      graphicEq: deck.graphicEq.map((input) => Number(input.value)),
      graphicEqPreset: deck.graphicEqPreset,
      graphicEqPresetValues: deck.graphicEqPresetValues
    }));
  } catch (error) {
    setAdminMessage(`A faixa continua carregada, mas as marcações não foram guardadas: ${error.message}`, "error");
  }
}

function restoreDeckPerformanceSettings(deckName) {
  const deck = audioDecks[deckName];
  clearDeckEqPreset(deckName);
  const stored = readDeckMeta(deck);
  const validBpm = Number(deck.track && deck.track.bpm) || Number(stored.bpm);
  deck.bpm.value = String(validBpm >= 40 && validBpm <= 240 ? validBpm : 120);
  const savedHotCues = Array.isArray(stored.hotCues) ? stored.hotCues : [];
  deck.hotCues = Array.from({ length: 8 }, (_, index) => (
    Number.isFinite(savedHotCues[index]) ? savedHotCues[index] : null
  ));
  const savedEq = stored.eq && typeof stored.eq === "object" ? stored.eq : {};
  Object.entries(deck.eq).forEach(([band, input]) => {
    const savedValue = Number(savedEq[band]);
    input.value = String(Number.isFinite(savedValue) ? Math.min(12, Math.max(-12, savedValue)) : 0);
    updateDeckEq(deckName, band);
  });
  const savedGraphicEq = Array.isArray(stored.graphicEq) ? stored.graphicEq : [];
  deck.graphicEq.forEach((input, index) => {
    const savedValue = Number(savedGraphicEq[index]);
    input.value = String(Number.isFinite(savedValue) ? Math.min(12, Math.max(-12, savedValue)) : 0);
    updateGraphicEq(deckName, index);
  });
  deck.graphicEqPreset = stored.graphicEqPreset === "muffled" && Array.isArray(stored.graphicEqPresetValues)
    ? "muffled"
    : null;
  deck.graphicEqPresetValues = deck.graphicEqPreset
    ? stored.graphicEqPresetValues.map((value) => Number.isFinite(Number(value)) ? Math.min(12, Math.max(-12, Number(value))) : 0)
    : null;
  syncGraphicEqPreset(deckName);
  deck.loopEnabled = false;
  deck.loopInSet = false;
  deck.loopOutSet = false;
  $("#deck" + deckName + "Loop").setAttribute("aria-pressed", "false");
  $("#deck" + deckName + "Loop").classList.remove("is-active");
  $("#deck" + deckName + "Loop").textContent = "4 BEAT / EXIT";
  const savedPitchRange = Number(stored.pitchRange);
  setPitchRange(deckName, [6, 10, 16, 25].includes(savedPitchRange) ? savedPitchRange : 10);
  updatePitchDisplay(deckName);
  updateHotCueLabels(deckName);
}

function updatePitchDisplay(deckName) {
  const deck = audioDecks[deckName];
  const rate = Number(deck.pitch.value);
  deck.audio.playbackRate = rate;
  $(`#deck${deckName}PitchValue`).textContent = `${Math.round((rate - 1) * 100)}% · ${(Number(deck.bpm.value) * rate).toFixed(1)} BPM`;
  updateRangeProgress(deck.pitch);
}

function updateDeckBpm(deckName) {
  const deck = audioDecks[deckName];
  const bpm = Number(deck.bpm.value);
  if (!Number.isFinite(bpm) || bpm < 40 || bpm > 240) {
    deck.bpm.setCustomValidity("Introduz um BPM entre 40 e 240.");
    window.siteNotify("Introduz um BPM entre 40 e 240.", { type: "warning" });
    deck.bpm.focus({ preventScroll: true });
    return;
  }
  deck.bpm.setCustomValidity("");
  updatePitchDisplay(deckName);
  saveDeckMeta(deck);
}

function syncDeckToOther(deckName) {
  const deck = audioDecks[deckName];
  const otherDeck = audioDecks[deckName === "A" ? "B" : "A"];
  if (!deck.audio.src || !otherDeck.audio.src) {
    throw new Error("Clique uma faixa nos dois decks antes de sincronizar.");
  }
  const targetBpm = Number(otherDeck.bpm.value) * otherDeck.audio.playbackRate;
  const targetRate = targetBpm / Number(deck.bpm.value);
  if (targetRate < Number(deck.pitch.min) || targetRate > Number(deck.pitch.max)) {
    throw new Error(`O BPM alvo fica fora do intervalo de pitch deste deck (${Math.round(Number(deck.pitch.min) * 100)}–${Math.round(Number(deck.pitch.max) * 100)}%).`);
  }
  deck.pitch.value = String(targetRate);
  updatePitchDisplay(deckName);
  setAdminMessage(`Deck ${deckName} sincronizado para ${targetBpm.toFixed(1)} BPM.`, "success");
}

function updateHotCueLabels(deckName) {
  const deck = audioDecks[deckName];
  deck.hotCues.forEach((time, index) => {
    const button = $(`[data-hot-cue="${deckName}:${index + 1}"]`);
    button.setAttribute("aria-label", time === null
      ? `Marcar CUE ${index + 1} no Deck ${deckName}`
      : `Saltar para CUE ${index + 1} no Deck ${deckName}, ${formatAudioTime(time)}`);
    button.title = time === null
      ? "Marca a posição atual da faixa"
      : `Salta para ${formatAudioTime(time)}; Shift+clique para remarcar`;
  });
  updatePerformancePads(deckName);
}

async function setHotCue(deckName, cueIndex, event = {}) {
  const deck = audioDecks[deckName];
  if (!deck.audio.src) throw new Error(`Clique uma faixa no Deck ${deckName} primeiro.`);
  const cue = deck.hotCues[cueIndex];
  if (event.altKey && cue !== null) {
    deck.hotCues[cueIndex] = null;
    saveDeckMeta(deck);
    setAdminMessage(`CUE ${cueIndex + 1} removida do Deck ${deckName}.`, "success");
  } else if (cue === null || event.shiftKey) {
    deck.hotCues[cueIndex] = deck.audio.currentTime;
    saveDeckMeta(deck);
    setAdminMessage(`CUE ${cueIndex + 1} marcada em ${formatAudioTime(deck.audio.currentTime)}.`, "success");
  } else {
    deck.audio.currentTime = cue;
    await prepareAudioPlayback();
    await deck.audio.play().catch((error) => {
      throw getAudioPlaybackError(error);
    });
    setAdminMessage(`Tocando a partir da CUE ${cueIndex + 1} · ${formatAudioTime(cue)}.`, "success");
  }
  updateHotCueLabels(deckName);
  updateDeckDisplay(deckName);
}

function clearDeckHotCues(deckName) {
  const deck = audioDecks[deckName];
  deck.hotCues.fill(null);
  saveDeckMeta(deck);
  updateHotCueLabels(deckName);
  setAdminMessage(`CUEs do Deck ${deckName} limpas.`, "success");
}

function updatePerformancePads(deckName) {
  const deck = audioDecks[deckName];
  const effectNames = ["BUZINA", "SIRENE", "LASER", "BUMBO", "CLAP", "SNARE", "HI-HAT", "SCRATCH"];
  const beatJumps = ["−16", "−8", "−4", "−1", "+1", "+4", "+8", "+16"];
  document.querySelectorAll(`.deck-${deckName.toLowerCase()} [data-hot-cue]`).forEach((button, index) => {
    if (deck.padMode === "hotcue") {
      const cue = deck.hotCues[index];
      button.textContent = cue === null ? `CUE ${index + 1}` : `CUE ${index + 1} · ${formatAudioTime(cue)}`;
      button.classList.toggle("is-active", cue !== null);
      return;
    }
    button.textContent = deck.padMode === "beatjump" ? beatJumps[index] : effectNames[index];
    button.classList.remove("is-active");
  });
  document.querySelectorAll(`[data-pad-mode^="${deckName}:"]`).forEach((button) => {
    const active = button.dataset.padMode === `${deckName}:${deck.padMode}`;
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("is-active", active);
  });
}

async function triggerPerformancePad(deckName, padIndex, event) {
  const deck = audioDecks[deckName];
  if (deck.padMode === "hotcue") {
    await setHotCue(deckName, padIndex, event);
    return;
  }
  if (deck.padMode === "beatjump") {
    if (!deck.audio.src || !Number.isFinite(deck.audio.duration)) {
      throw new Error(`Clique uma faixa no Deck ${deckName} para usar Beat Jump.`);
    }
    const beatOffsets = [-16, -8, -4, -1, 1, 4, 8, 16];
    const beatDuration = 60 / (Number(deck.bpm.value) * deck.audio.playbackRate);
    deck.audio.currentTime = Math.min(
      deck.audio.duration - .01,
      Math.max(0, deck.audio.currentTime + beatOffsets[padIndex] * beatDuration)
    );
    updateDeckDisplay(deckName);
    return;
  }
  const effects = ["horn", "siren", "laser", "kick", "clap", "snare", "hihat", "scratch"];
  const pad = $(`.deck-${deckName.toLowerCase()} [data-hot-cue="${deckName}:${padIndex + 1}"]`);
  await playDjEffect(effects[padIndex]);
  pad.classList.add("is-active");
  window.setTimeout(() => pad.classList.remove("is-active"), 240);
}

function setPitchRange(deckName, range) {
  const deck = audioDecks[deckName];
  const supportedRanges = [6, 10, 16, 25];
  if (!deck || !supportedRanges.includes(range)) throw new Error("Intervalo de pitch não suportado.");
  deck.pitchRange = range;
  deck.pitch.min = String(1 - range / 100);
  deck.pitch.max = String(1 + range / 100);
  const rate = Math.min(Number(deck.pitch.max), Math.max(Number(deck.pitch.min), Number(deck.pitch.value)));
  deck.pitch.value = String(rate);
  document.querySelectorAll(`[data-pitch-range^="${deckName}:"]`).forEach((button) => {
    const active = Number(button.dataset.pitchRange.split(":")[1]) === range;
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("is-active", active);
  });
  updatePitchDisplay(deckName);
}

function applyPitchBend(deckName, direction) {
  const deck = audioDecks[deckName];
  if (!deck) return;
  window.clearTimeout(deck.pitchBendTimer);
  const baseRate = Number(deck.pitch.value);
  const bendRate = Math.min(Number(deck.pitch.max), Math.max(Number(deck.pitch.min), baseRate + direction * .035));
  deck.audio.playbackRate = bendRate;
  deck.pitchBendTimer = window.setTimeout(() => {
    deck.audio.playbackRate = Number(deck.pitch.value);
  }, 220);
}

function applyPlatterAction(deckName, action) {
  const deck = audioDecks[deckName];
  if (!deck || !deck.audio.src) throw new Error(`Clique uma faixa no Deck ${deckName} primeiro.`);
  window.clearTimeout(deck.brakeTimer);
  if (action === "backspin") {
    deck.audio.currentTime = Math.max(0, deck.audio.currentTime - 1.4);
    deck.audio.playbackRate = Math.max(Number(deck.pitch.min), Number(deck.pitch.value) * .55);
    deck.brakeTimer = window.setTimeout(() => {
      deck.audio.playbackRate = Number(deck.pitch.value);
    }, 420);
    return;
  }
  if (action === "brake") {
    const initialRate = deck.audio.playbackRate;
    const startedAt = performance.now();
    const step = () => {
      const progress = Math.min(1, (performance.now() - startedAt) / 650);
      deck.audio.playbackRate = Math.max(.1, initialRate * (1 - progress));
      if (progress < 1) deck.brakeTimer = window.setTimeout(step, 24);
      else deck.audio.pause();
    };
    step();
    return;
  }
  if (action === "release") {
    deck.audio.playbackRate = Number(deck.pitch.value);
    if (deck.audio.paused) {
      playDeck(deckName).catch((error) => reportError(error, adminNotice, `Release Deck ${deckName}`));
    }
  }
}

function setDeckLoopIn(deckName) {
  const deck = audioDecks[deckName];
  if (!deck.audio.src || !Number.isFinite(deck.audio.duration)) {
    throw new Error(`Clique uma faixa no Deck ${deckName} antes de marcar IN.`);
  }
  deck.loopStart = deck.audio.currentTime;
  deck.loopInSet = true;
  deck.loopOutSet = false;
  deck.loopEnabled = false;
  $(`#deck${deckName}InAdjust`).classList.add("is-active");
  $(`#deck${deckName}OutAdjust`).classList.remove("is-active");
  $(`#deck${deckName}Loop`).setAttribute("aria-pressed", "false");
  setAdminMessage(`IN marcado em ${formatAudioTime(deck.loopStart)} no Deck ${deckName}.`, "success");
}

function setDeckLoopOut(deckName) {
  const deck = audioDecks[deckName];
  if (!deck.loopInSet || deck.audio.currentTime <= deck.loopStart) {
    throw new Error("Marca primeiro o ponto IN e depois define OUT.");
  }
  deck.loopEnd = deck.audio.currentTime;
  deck.loopOutSet = true;
  deck.loopEnabled = true;
  $(`#deck${deckName}OutAdjust`).classList.add("is-active");
  $(`#deck${deckName}Loop`).setAttribute("aria-pressed", "true");
  $(`#deck${deckName}Loop`).classList.add("is-active");
  $(`#deck${deckName}Loop`).textContent = "EXIT LOOP";
  setAdminMessage(`Loop definido entre ${formatAudioTime(deck.loopStart)} e ${formatAudioTime(deck.loopEnd)}.`, "success");
}

async function callDeckCue(deckName) {
  const deck = audioDecks[deckName];
  if (!deck.audio.src) throw new Error(`Clique uma faixa no Deck ${deckName} primeiro.`);
  if (deck.loopEnabled) {
    deck.audio.currentTime = deck.loopStart;
    if (deck.audio.paused) await playDeck(deckName);
    return;
  }
  if (deck.hotCues[0] === null) {
    await setHotCue(deckName, 0);
    return;
  }
  deck.audio.currentTime = deck.hotCues[0];
  await playDeck(deckName);
}

function toggleDeckLoop(deckName) {
  const deck = audioDecks[deckName];
  if (!deck.audio.src) throw new Error(`Clique uma faixa no Deck ${deckName} primeiro.`);
  deck.loopEnabled = !deck.loopEnabled;
  if (deck.loopEnabled) {
    if (!(deck.loopInSet && deck.loopOutSet && deck.loopEnd > deck.loopStart)) {
      const beats = 4;
      const bpm = Number(deck.bpm.value) * deck.audio.playbackRate;
      const loopDuration = beats * 60 / bpm;
      deck.loopStart = deck.audio.currentTime;
      deck.loopEnd = Math.min(deck.audio.duration || deck.loopStart + loopDuration, deck.loopStart + loopDuration);
    }
    if (deck.loopEnd <= deck.loopStart) {
      deck.loopEnabled = false;
      throw new Error("Não há quatro batidas disponíveis antes do fim da faixa.");
    }
  } else {
    deck.loopInSet = false;
    deck.loopOutSet = false;
    $(`#deck${deckName}InAdjust`).classList.remove("is-active");
    $(`#deck${deckName}OutAdjust`).classList.remove("is-active");
  }
  const button = $(`#deck${deckName}Loop`);
  button.setAttribute("aria-pressed", String(deck.loopEnabled));
  button.classList.toggle("is-active", deck.loopEnabled);
  button.textContent = deck.loopEnabled ? "EXIT LOOP" : "4 BEAT / EXIT";
}

async function toggleCueMonitor(deckName) {
  const deck = audioDecks[deckName];
  const cueAudio = cueAudioElements[deckName];
  const button = $(`#deck${deckName}Monitor`);
  if (!deck.audio.src) throw new Error(`Clique uma faixa no Deck ${deckName} primeiro.`);
  if (!cueAudio.paused) {
    cueAudio.pause();
    button.textContent = "Pré-escuta";
    button.setAttribute("aria-pressed", "false");
    return;
  }
  if (cueAudio.src !== deck.audio.src) cueAudio.src = deck.audio.src;
  cueAudio.currentTime = deck.audio.currentTime;
  cueAudio.playbackRate = deck.audio.playbackRate;
  await cueAudio.play();
  button.textContent = "Parar CUE";
  button.setAttribute("aria-pressed", "true");
}

async function chooseCueOutput(deckName) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.selectAudioOutput
    || typeof cueAudioElements[deckName].setSinkId !== "function") {
    throw new Error("A seleção de saída CUE não é suportada neste navegador. Use a saída de áudio padrão.");
  }
  const device = await navigator.mediaDevices.selectAudioOutput();
  await cueAudioElements[deckName].setSinkId(device.deviceId);
  setAdminMessage(`Pré-escuta do Deck ${deckName} enviada para ${device.label || "a saída escolhida"}.`, "success");
}

function drawDeckWaveform(deckName) {
  const deck = audioDecks[deckName];
  const analyser = deckAnalyserNodes[deckName];
  const samples = deckAnalyserSamples[deckName];
  const canvas = deck.waveform;
  if (!canvas || !analyser || !samples) return;
  const context = canvas.getContext("2d");
  if (!context) return;
  analyser.getByteTimeDomainData(samples);
  const width = canvas.width;
  const height = canvas.height;
  const midpoint = height / 2;
  context.clearRect(0, 0, width, height);
  context.strokeStyle = deckName === "A" ? "#f56d00" : "#e78e41";
  context.lineWidth = 2;
  context.beginPath();
  const step = Math.max(1, Math.floor(samples.length / width));
  for (let x = 0; x < width; x += 1) {
    const value = (samples[x * step] - 128) / 128;
    const y = midpoint + value * midpoint * .82;
    if (x === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.stroke();
  const progress = Number.isFinite(deck.audio.duration) && deck.audio.duration > 0
    ? deck.audio.currentTime / deck.audio.duration
    : 0;
  if (Number.isFinite(deck.audio.duration) && deck.audio.duration > 0) {
    const secondsPerBar = 4 * 60 / (Number(deck.bpm.value) * deck.audio.playbackRate);
    context.strokeStyle = "rgba(255,255,255,.13)";
    context.lineWidth = 1;
    context.beginPath();
    for (let beat = 0; beat * secondsPerBar < deck.audio.duration; beat += 1) {
      const x = beat * secondsPerBar / deck.audio.duration * width;
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    context.stroke();
  }
  context.fillStyle = "rgba(228,189,121,.12)";
  context.fillRect(0, 0, width * progress, height);
  context.strokeStyle = "rgba(255,255,255,.55)";
  context.beginPath();
  context.moveTo(width * progress, 0);
  context.lineTo(width * progress, height);
  context.stroke();
}

async function setDeckTrack(deckName, track) {
  const deck = audioDecks[deckName];
  if (!deck || !track) return;
  const localFile = track.localFile;
  if (localFile && !getAudioMimeType(localFile)) {
    throw new Error("Escolha um arquivo de áudio MP3, WAV, M4A, OGG ou FLAC.");
  }
  const source = localFile ? URL.createObjectURL(localFile) : await getTrackSource(track);
  const previousObjectUrl = deck.audio.dataset.objectUrl;
  deck.audio.pause();
  if (previousObjectUrl) URL.revokeObjectURL(previousObjectUrl);
  if (source.startsWith("blob:")) deck.audio.dataset.objectUrl = source;
  else delete deck.audio.dataset.objectUrl;
  if (localFile) deck.audio.dataset.localFile = "true";
  else delete deck.audio.dataset.localFile;
  deck.audio.src = source;
  deck.audio.load();
  deck.track = track;
  cueAudioElements[deckName].pause();
  cueAudioElements[deckName].src = source;
  $(`#deck${deckName}Monitor`).textContent = "Pré-escuta";
  $(`#deck${deckName}Monitor`).setAttribute("aria-pressed", "false");
  deck.select.value = localFile ? "" : track.id;
  deck.title.textContent = track.title;
  restoreDeckPerformanceSettings(deckName);
  renderDeckTrackPicker(deckName);
  updateDeckDisplay(deckName);
  applyMixer();
}

function formatAudioTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function updateDeckDisplay(deckName) {
  const deck = audioDecks[deckName];
  if (!deck) return;
  const duration = deck.audio.duration;
  const currentTime = deck.audio.currentTime || 0;
  const playing = !deck.audio.paused && !deck.audio.ended;
  deck.status.textContent = playing ? "A TOCAR" : deck.audio.ended ? "FIM" : deck.audio.src ? "PRONTO" : "PARADO";
  deck.status.classList.toggle("is-playing", playing);
  deck.status.classList.toggle("is-ready", !playing && Boolean(deck.audio.src));
  deck.time.textContent = formatAudioTime(currentTime);
  deck.duration.textContent = formatAudioTime(duration);
  deck.seek.value = Number.isFinite(duration) && duration > 0
    ? String(Math.round(currentTime / duration * 1000))
    : "0";
  updateRangeProgress(deck.seek);
  const playButton = $(`#deck${deckName}Play`);
  playButton.querySelector("[data-play-icon]").hidden = playing;
  playButton.querySelector("[data-pause-icon]").hidden = !playing;
  playButton.querySelector("[data-deck-play-label]").textContent = playing ? "Pausar" : "Tocar";
  playButton.setAttribute("aria-label", `${playing ? "Pausar" : "Tocar"} Deck ${deckName}`);
  playButton.classList.toggle("is-playing", playing);
  const cueButton = $(`#deck${deckName}Pause`);
  cueButton.querySelector("span").textContent = deck.hotCues[0] === null ? "Marcar CUE" : "Voltar CUE";
  $(`.deck-${deckName.toLowerCase()} .deck-platter`).classList.toggle("is-spinning", playing);
  if (currentRadioTrackTitle === deck.title.textContent) updateNowPlayingProgress(deckName);
  drawDeckWaveform(deckName);
}

function applyMixer() {
  const crossfade = Number($("#crossfader").value) / 100;
  const master = Number($("#masterVolume").value);
  updateRangeProgress($("#crossfader"));
  updateRangeProgress($("#masterVolume"));
  updateRangeProgress(audioDecks.A.volume);
  updateRangeProgress(audioDecks.B.volume);
  const gainA = Number(audioDecks.A.volume.value) * (1 - crossfade);
  const gainB = Number(audioDecks.B.volume.value) * crossfade;
  $("#volumeAValue").textContent = `${Math.round(Number(audioDecks.A.volume.value) * 100)}%`;
  $("#volumeBValue").textContent = `${Math.round(Number(audioDecks.B.volume.value) * 100)}%`;
  $("#masterVolumeValue").textContent = `${Math.round(master * 100)}%`;
  const musicGain = microphoneDucked ? .2 : 1;
  if (masterGainNode && audioContext) masterGainNode.gain.setTargetAtTime(master * musicGain, audioContext.currentTime, .12);
  if (deckAudioNodes.A && audioContext) deckAudioNodes.A.gain.setTargetAtTime(gainA, audioContext.currentTime, .025);
  else audioDecks.A.audio.volume = gainA * master;
  if (deckAudioNodes.B && audioContext) deckAudioNodes.B.gain.setTargetAtTime(gainB, audioContext.currentTime, .025);
  else audioDecks.B.audio.volume = gainB * master;
}

function updateRangeProgress(input) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const value = Number(input.value);
  const progress = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  input.style.setProperty("--range-progress", `${progress * 100}%`);
}

function rampCrossfader(target, duration = 1800) {
  cancelAnimationFrame(fadeFrame);
  const start = Number($("#crossfader").value);
  const startedAt = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = progress * progress * (3 - 2 * progress);
    $("#crossfader").value = String(start + (target - start) * eased);
    applyMixer();
    if (progress < 1) fadeFrame = requestAnimationFrame(step);
  };
  fadeFrame = requestAnimationFrame(step);
}

async function playDeck(deckName, { fromAutoDj = false } = {}) {
  const deck = audioDecks[deckName];
  if (!deck) return;
  if (autoDj && !fromAutoDj) stopAutoDj();
  await prepareAudioPlayback();
  if (!deck.audio.src) {
    const track = tracks.find((entry) => entry.id === deck.select.value);
    if (!track) throw new Error(`Escolha uma faixa para o Deck ${deckName}.`);
    await setDeckTrack(deckName, track);
  }
  if (!autoDj) currentDeck = deckName;
  try {
    await deck.audio.play();
  } catch (error) {
    throw getAudioPlaybackError(error);
  }
  updateDeckDisplay(deckName);
  $("#autoDjStatus").textContent = `${hostingLive ? "Ao vivo" : "Localmente"}: ${deck.title.textContent}${hostingLive ? "" : " · entre ao vivo para transmitir"}`;
  if (!autoDj && hostingLive) logDeckPlayback(deckName);
  announceDeck(deckName, true);
}

async function startAutoDj() {
  if (!playlist.length) throw new Error("Adicione músicas à playlist antes de iniciar o Auto DJ.");
  if (djLive && !hostingLive) {
    throw new Error(`O ${liveDjName} já está ao vivo. O Auto DJ poderá iniciar quando essa transmissão terminar.`);
  }
  const manualDeckPlaying = Object.values(audioDecks).some(({ audio }) => !audio.paused && !audio.ended);
  if (hostingLive && !autoDj && manualDeckPlaying) {
    throw new Error("Pause a faixa atual antes de iniciar o Auto DJ.");
  }
  if (!hostingLive && !djLive && navigator.onLine && client && currentUser && isAdmin && roomChannelReady) {
    await startDjLive();
  }
  await prepareAudioPlayback();
  cancelAnimationFrame(fadeFrame);
  Object.values(audioDecks).forEach(({ audio }) => audio.pause());
  autoDj = true;
  currentQueueIndex = 0;
  currentDeck = "A";
  const firstTrack = playlist[currentQueueIndex].tracks;
  await setDeckTrack(currentDeck, firstTrack);
  $("#crossfader").value = "0";
  applyMixer();
  await playDeck(currentDeck, { fromAutoDj: true });
  $("#autoDjButtonLabel").textContent = "Parar Auto DJ";
  $("#autoDjButton .auto-play-icon").hidden = true;
  $("#autoDjButton .auto-pause-icon").hidden = false;
  $("#autoDjStatus").textContent = hostingLive
    ? `Ao vivo: ${firstTrack.title}`
    : `Localmente: ${firstTrack.title} · entre ao vivo para transmitir`;
  logDeckPlayback(currentDeck, firstTrack);
}

async function nextAutoDjTrack() {
  if (!playlist.length) throw new Error("A playlist está vazia.");
  currentQueueIndex = (currentQueueIndex + 1) % playlist.length;
  const oldDeck = currentDeck;
  const nextDeck = currentDeck === "A" ? "B" : "A";
  const nextTrack = playlist[currentQueueIndex].tracks;
  await setDeckTrack(nextDeck, nextTrack);
  await playDeck(nextDeck, { fromAutoDj: true });
  currentDeck = nextDeck;
  rampCrossfader(nextDeck === "B" ? 100 : 0);
  window.setTimeout(() => {
    audioDecks[oldDeck].audio.pause();
    applyMixer();
  }, 1900);
  $("#autoDjStatus").textContent = `${hostingLive ? "Ao vivo" : "Localmente"}: ${nextTrack.title}${hostingLive ? "" : " · entre ao vivo para transmitir"}`;
  logDeckPlayback(nextDeck, nextTrack);
}

async function logPlayback(track) {
  const savedAdmin = localStorage.getItem("dj-live-offline-admin") === "true";
  if (!navigator.onLine || !client || !currentUser || !isAdmin) {
    if (savedAdmin) {
      await saveOfflinePlaybackLog(track);
      setAdminMessage(`A reprodução de “${track.title}” foi registada neste dispositivo e será sincronizada quando voltar a estar ligado.`, "success");
    }
    return;
  }
  try {
    await insertPlaybackLog({
      actor_id: currentUser.id,
      track_id: track.id,
      track_title: track.title,
      dj_name: getActiveDjName(),
      played_on_air: hostingLive
    });
  } catch (error) {
    if (savedAdmin) {
      await saveOfflinePlaybackLog(track);
      setAdminMessage(`Falha na nuvem; “${track.title}” entrou na fila de sincronização local.`, "error");
      return;
    }
    throw error;
  }
  await loadAdminHistory();
  await Promise.all([
    loadPublicHistory().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar o histórico público")),
    loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"))
  ]);
}

async function insertPlaybackLog(record) {
  const playbackRecord = { ...record, played_at: record.played_at || new Date().toISOString() };
  const insertRecord = { ...playbackRecord };
  let legacyDjName = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { error } = await client.from("playback_logs").insert(insertRecord);
    if (!error) break;
    if (isMissingSchemaObject(error, "played_on_air") && "played_on_air" in insertRecord) {
      delete insertRecord.played_on_air;
      continue;
    }
    if (isMissingSchemaObject(error, "dj_name") && "dj_name" in insertRecord) {
      legacyDjName = insertRecord.dj_name;
      delete insertRecord.dj_name;
      continue;
    }
    throw error;
  }
  if (legacyDjName !== null) {
    const { error } = await client.from("admin_logs").insert({
      actor_id: currentUser.id,
      action: `Tocou: ${playbackRecord.track_title}`,
      details: {
        dj_name: legacyDjName,
        track_title: playbackRecord.track_title,
        played_at: playbackRecord.played_at
      }
    });
    if (error) throw error;
  }
}

async function syncOfflinePlaybackLogs() {
  if (!client || !currentUser || !isAdmin || !navigator.onLine) return;
  const logs = await getOfflinePlaybackLogs();
  for (const entry of logs) {
    await insertPlaybackLog({
      actor_id: currentUser.id,
      track_id: entry.track_id,
      track_title: entry.track_title,
      dj_name: entry.dj_name || null,
      played_at: entry.played_at
    });
    await deleteOfflinePlaybackLog(entry.local_id);
  }
  if (logs.length) await loadAdminHistory();
}

function stopAutoDj() {
  autoDj = false;
  cancelAnimationFrame(fadeFrame);
  Object.values(audioDecks).forEach(({ audio }) => audio.pause());
  $("#autoDjButtonLabel").textContent = "Iniciar Auto DJ";
  $("#autoDjButton .auto-play-icon").hidden = false;
  $("#autoDjButton .auto-pause-icon").hidden = true;
  $("#autoDjStatus").textContent = "Auto DJ parado";
}

async function loadLocalRecordings() {
  recordingObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  recordingObjectUrls = [];
  const recordings = await getOfflineRecordings();
  if (!recordings.length) {
    renderEmptyList($("#localRecordingList"), "Nenhuma gravação guardada neste dispositivo.");
    return;
  }
  $("#localRecordingList").replaceChildren(...recordings.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((recording) => {
    const item = document.createElement("li");
    item.className = "local-recording-item";
    const title = document.createElement("strong");
    title.textContent = `Transmissão · ${new Date(recording.created_at).toLocaleString("pt-BR")}`;
    const player = document.createElement("audio");
    player.controls = true;
    player.preload = "none";
    const url = URL.createObjectURL(recording.blob);
    recordingObjectUrls.push(url);
    player.src = url;
    const download = document.createElement("a");
    download.href = url;
    download.download = `dj-radio-${recording.created_at.slice(0, 10)}.webm`;
    download.textContent = "Descarregar";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Apagar";
    remove.dataset.deleteRecording = String(recording.id);
    item.append(title, player, download, remove);
    return item;
  }));
}

async function toggleEmissionRecording() {
  if (!isAdmin || !hostingLive) {
    throw new Error("A gravação da transmissão só pode começar enquanto um DJ autorizado está ao vivo.");
  }
  if (recorder && recorder.state !== "inactive") {
    recorder.stop();
    return;
  }
  if (!window.MediaRecorder || !mixDestination) {
    throw new Error("Este navegador não suporta gravar o áudio da transmissão.");
  }
  const preferredType = "audio/webm;codecs=opus";
  const options = MediaRecorder.isTypeSupported(preferredType) ? { mimeType: preferredType } : {};
  recordingChunks = [];
  recorder = new MediaRecorder(mixDestination.stream, options);
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size) recordingChunks.push(event.data);
  });
  recorder.addEventListener("error", (event) => {
    reportError(event.error || new Error("Falha ao gravar o áudio."), $("#recordingStatus"), "Gravação interrompida");
  });
  recorder.addEventListener("stop", () => {
    const blob = new Blob(recordingChunks, { type: recorder.mimeType || "audio/webm" });
    const createdAt = new Date().toISOString();
    saveOfflineRecording({ created_at: createdAt, blob })
      .then(loadLocalRecordings)
      .then(() => setMessage($("#recordingStatus"), "Gravação guardada neste dispositivo.", "success"))
      .catch((error) => reportError(error, $("#recordingStatus"), "Não foi possível salvar a gravação"));
    recordingChunks = [];
    recorder = null;
    $("#recordMixButton").textContent = "Gravar transmissão";
    $("#recordMixButton").classList.remove("is-active");
  }, { once: true });
  recorder.start(1000);
  $("#recordMixButton").textContent = "Parar gravação";
  $("#recordMixButton").classList.add("is-active");
  setMessage($("#recordingStatus"), "Gravando o áudio da transmissão. A gravação fica apenas neste navegador.");
}

function stopEmissionRecording() {
  if (recorder && recorder.state !== "inactive") recorder.stop();
}

function bindJogWheel(deckName) {
  const deck = audioDecks[deckName];
  const wheel = $(`#deck${deckName}Platter`);
  let gesture = null;
  const clampTime = (time) => Math.min(Math.max(0, time), Math.max(0, deck.audio.duration - .01));
  const pointerAngle = (event) => {
    const bounds = wheel.getBoundingClientRect();
    return Math.atan2(
      event.clientY - (bounds.top + bounds.height / 2),
      event.clientX - (bounds.left + bounds.width / 2)
    );
  };
  const finishScratch = (event) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    deck.audio.playbackRate = gesture.playbackRate;
    gesture = null;
    wheel.classList.remove("is-scratching");
  };

  wheel.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !Number.isFinite(deck.audio.duration) || deck.audio.duration <= 0) return;
    event.preventDefault();
    gesture = {
      pointerId: event.pointerId,
      angle: pointerAngle(event),
      totalAngle: 0,
      lastMovedAt: performance.now(),
      playbackRate: deck.audio.playbackRate
    };
    wheel.style.setProperty("--scratch-angle", "0rad");
    wheel.setPointerCapture(event.pointerId);
    wheel.classList.add("is-scratching");
  });
  wheel.addEventListener("pointermove", (event) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const angle = pointerAngle(event);
    let delta = angle - gesture.angle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    const now = performance.now();
    const elapsed = Math.max(.008, (now - gesture.lastMovedAt) / 1000);
    if (wheel.classList.contains("is-vinyl-mode")) {
      const seconds = delta / (Math.PI * 2) * 2.7;
      deck.audio.currentTime = clampTime(deck.audio.currentTime + seconds);
      deck.audio.playbackRate = Math.min(2.5, Math.max(.25, .35 + Math.abs(delta / elapsed) / (Math.PI * 2)));
    } else {
      const bend = Math.min(.25, Math.max(-.25, delta * 1.5));
      deck.audio.playbackRate = Math.min(Number(deck.pitch.max), Math.max(Number(deck.pitch.min), gesture.playbackRate + bend));
    }
    gesture.angle = angle;
    gesture.totalAngle += delta;
    gesture.lastMovedAt = now;
    wheel.style.setProperty("--scratch-angle", `${gesture.totalAngle}rad`);
    updateDeckDisplay(deckName);
  });
  wheel.addEventListener("pointerup", finishScratch);
  wheel.addEventListener("pointercancel", finishScratch);
  wheel.addEventListener("lostpointercapture", finishScratch);
  wheel.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key) || !Number.isFinite(deck.audio.duration)) return;
    event.preventDefault();
    deck.audio.currentTime = clampTime(deck.audio.currentTime + (event.key === "ArrowRight" ? .5 : -.5));
    updateDeckDisplay(deckName);
  });
}

function buildGraphicEqualizerPanel() {
  const disclosure = document.createElement("details");
  disclosure.className = "graphic-eq-disclosure";
  disclosure.open = !window.matchMedia("(max-width: 760px)").matches;
  const summary = document.createElement("summary");
  summary.textContent = "Ajuste fino do som";
  const panel = document.createElement("section");
  panel.className = "graphic-eq-bay";
  panel.setAttribute("aria-label", "Equalizadores gráficos dos decks");
  const heading = document.createElement("header");
  heading.className = "graphic-eq-bay-heading";
  const title = document.createElement("div");
  title.innerHTML = '<p class="section-number">AJUSTE FINO DE SOM</p><h4>Equalizador gráfico</h4>';
  const description = document.createElement("p");
  description.textContent = "Arrasta os pontos para cima para realçar frequências e para baixo para as cortar. Cada deck é independente.";
  heading.append(title, description);
  const decks = document.createElement("div");
  decks.className = "graphic-eq-decks";
  panel.append(heading, decks);

  const svgNamespace = "http://www.w3.org/2000/svg";
  const makeSvgElement = (tag, attributes) => {
    const element = document.createElementNS(svgNamespace, tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
    return element;
  };
  const addText = (svg, text, x, y, className, anchor) => {
    const label = makeSvgElement("text", { x, y, "text-anchor": anchor || "middle", class: className });
    label.textContent = text;
    svg.append(label);
  };

  ["A", "B"].forEach((deckName) => {
    const deck = audioDecks[deckName];
    const card = document.createElement("section");
    card.className = "graphic-eq-deck";
    const cardHeading = document.createElement("div");
    cardHeading.className = "graphic-eq-deck-heading";
    const deckTitle = document.createElement("h5");
    deckTitle.textContent = `DECK ${deckName}`;
    const actions = document.createElement("div");
    actions.className = "graphic-eq-actions";
    const muffle = createHardwareButton("ABAFAR");
    muffle.dataset.graphicEqAction = `${deckName}:muffle`;
    muffle.setAttribute("aria-pressed", "false");
    const reset = createHardwareButton("REPOR");
    reset.dataset.graphicEqAction = `${deckName}:reset`;
    actions.append(muffle, reset);
    cardHeading.append(deckTitle, actions);

    const chart = document.createElement("div");
    chart.className = "graphic-eq-chart";
    chart.setAttribute("role", "group");
    chart.setAttribute("aria-label", `Equalizador gráfico do Deck ${deckName}. Arrasta os pontos para aumentar ou cortar cada frequência.`);
    const svg = makeSvgElement("svg", {
      viewBox: "0 0 640 290",
      class: "graphic-eq-svg",
      "data-graphic-eq-deck": deckName,
      "aria-hidden": "true",
      focusable: "false"
    });
    const defs = makeSvgElement("defs", {});
    const gradient = makeSvgElement("linearGradient", {
      id: `graphicEqGradient${deckName}`,
      x1: "0",
      x2: "0",
      y1: "0",
      y2: "1"
    });
    gradient.append(
      makeSvgElement("stop", { offset: "0%", "stop-color": "#32d477", "stop-opacity": ".44" }),
      makeSvgElement("stop", { offset: "100%", "stop-color": "#32d477", "stop-opacity": ".04" })
    );
    defs.append(gradient);
    svg.append(defs);

    [45, GRAPHIC_EQ_ZERO_Y, 225].forEach((y, index) => {
      svg.append(makeSvgElement("line", {
        x1: "78",
        x2: "610",
        y1: y,
        y2: y,
        class: index === 1 ? "graphic-eq-zero-line" : "graphic-eq-grid-line"
      }));
      addText(svg, ["+12 dB", "0 dB", "−12 dB"][index], 8, y + 4, "graphic-eq-axis-label", "start");
    });
    GRAPHIC_EQ_POINTS.forEach((x) => {
      svg.append(makeSvgElement("line", {
        x1: x,
        x2: x,
        y1: "45",
        y2: "225",
        class: "graphic-eq-grid-line"
      }));
    });
    const area = makeSvgElement("path", { class: "graphic-eq-area", d: "" });
    const curve = makeSvgElement("path", { class: "graphic-eq-curve", d: "" });
    svg.append(area, curve);
    GRAPHIC_EQ_BANDS.forEach((band, index) => {
      svg.append(makeSvgElement("circle", {
        cx: GRAPHIC_EQ_POINTS[index],
        cy: GRAPHIC_EQ_ZERO_Y,
        r: "10",
        class: "graphic-eq-point-halo"
      }));
      svg.append(makeSvgElement("circle", {
        cx: GRAPHIC_EQ_POINTS[index],
        cy: GRAPHIC_EQ_ZERO_Y,
        r: "4.5",
        class: "graphic-eq-point",
        "data-graphic-eq-point": `${deckName}:${index}`
      }));
      addText(svg, band.label, GRAPHIC_EQ_POINTS[index], 258, "graphic-eq-frequency", "middle");
    });
    chart.append(svg);

    const controls = document.createElement("div");
    controls.className = "graphic-eq-band-controls";
    deck.graphicEq = GRAPHIC_EQ_BANDS.map((band, index) => {
      const label = document.createElement("label");
      label.className = "graphic-eq-band-control";
      const frequency = document.createElement("span");
      frequency.textContent = band.label;
      const input = document.createElement("input");
      input.type = "range";
      input.min = "-12";
      input.max = "12";
      input.step = ".5";
      input.value = "0";
      input.dataset.graphicEq = `${deckName}:${index}`;
      input.setAttribute("aria-label", `Ganho em ${band.label} no Deck ${deckName}`);
      const output = document.createElement("output");
      output.dataset.graphicEqValue = `${deckName}:${index}`;
      output.textContent = "0.0 dB";
      label.append(frequency, input, output);
      controls.append(label);
      return input;
    });
    card.append(cardHeading, chart, controls);
    decks.append(card);
  });

  const studio = $(".mixer-studio");
  disclosure.append(summary, panel);
  studio.after(disclosure);
  ["A", "B"].forEach((deckName) => {
    GRAPHIC_EQ_BANDS.forEach((_, index) => updateGraphicEq(deckName, index));
  });
  panel.querySelectorAll(".graphic-eq-svg").forEach((svg) => {
    let activePointerId = null;
    let activeBandIndex = null;
    const updateAtPointer = (event) => {
      const bounds = svg.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = (event.clientX - bounds.left) / bounds.width * 640;
      const y = (event.clientY - bounds.top) / bounds.height * 290;
      const nearestBandIndex = GRAPHIC_EQ_POINTS.reduce((closest, point, index) => (
        Math.abs(point - x) < Math.abs(GRAPHIC_EQ_POINTS[closest] - x) ? index : closest
      ), 0);
      const bandIndex = activeBandIndex === null ? nearestBandIndex : activeBandIndex;
      const value = Math.max(-12, Math.min(12, (GRAPHIC_EQ_ZERO_Y - y) / GRAPHIC_EQ_PIXELS_PER_DB));
      const input = audioDecks[svg.dataset.graphicEqDeck].graphicEq[bandIndex];
      input.value = String(Math.round(value * 2) / 2);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    svg.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      event.preventDefault();
      activePointerId = event.pointerId;
      const bounds = svg.getBoundingClientRect();
      const pointerX = (event.clientX - bounds.left) / bounds.width * 640;
      activeBandIndex = GRAPHIC_EQ_POINTS.reduce((closest, point, index) => (
        Math.abs(point - pointerX) < Math.abs(GRAPHIC_EQ_POINTS[closest] - pointerX) ? index : closest
      ), 0);
      svg.setPointerCapture(event.pointerId);
      updateAtPointer(event);
    });
    svg.addEventListener("pointermove", (event) => {
      if (activePointerId === event.pointerId) updateAtPointer(event);
    });
    const finishPointer = (event) => {
      if (activePointerId !== event.pointerId) return;
      activePointerId = null;
      activeBandIndex = null;
      const deckName = svg.dataset.graphicEqDeck;
      saveDeckMeta(audioDecks[deckName]);
    };
    svg.addEventListener("pointerup", finishPointer);
    svg.addEventListener("pointercancel", finishPointer);
    svg.addEventListener("lostpointercapture", finishPointer);
  });
}

function bindDeckEqControl(deckName, band, input) {
  const dial = input.closest(".eq-knob-face");
  let activePointerId = null;
  const setFromPointer = (event) => {
    const bounds = dial.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    if (Math.hypot(event.clientX - centerX, event.clientY - centerY) < 3) return;
    const angle = Math.atan2(
      event.clientY - centerY,
      event.clientX - centerX
    ) * 180 / Math.PI;
    let relativeAngle = (angle - 135 + 360) % 360;
    if (relativeAngle > 270) {
      const distanceFromStart = Math.min(relativeAngle, 360 - relativeAngle);
      const distanceFromEnd = Math.abs(relativeAngle - 270);
      relativeAngle = distanceFromStart <= distanceFromEnd ? 0 : 270;
    }
    const minimum = Number(input.min);
    const maximum = Number(input.max);
    const step = Number(input.step) || 1;
    const rawValue = minimum + relativeAngle / 270 * (maximum - minimum);
    const steppedValue = minimum + Math.round((rawValue - minimum) / step) * step;
    input.value = String(Number(Math.min(maximum, Math.max(minimum, steppedValue)).toFixed(2)));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  dial.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    input.focus({ preventScroll: true });
    activePointerId = event.pointerId;
    dial.setPointerCapture(event.pointerId);
    setFromPointer(event);
  });
  dial.addEventListener("pointermove", (event) => {
    if (activePointerId === event.pointerId) setFromPointer(event);
  });
  const finish = (event) => {
    if (activePointerId !== event.pointerId) return;
    activePointerId = null;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  dial.addEventListener("pointerup", finish);
  dial.addEventListener("pointercancel", finish);
  dial.addEventListener("lostpointercapture", finish);
  input.addEventListener("input", () => {
    if (audioDecks[deckName].eqPreset) clearDeckEqPreset(deckName);
    updateDeckEq(deckName, band);
  });
  input.addEventListener("change", () => saveDeckMeta(audioDecks[deckName]));
}

function createHardwareButton(label, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "hardware-button";
  button.textContent = label;
  if (id) button.id = id;
  return button;
}

function buildPhysicalConsole() {
  const mobileViewport = window.matchMedia("(max-width: 760px)").matches;
  document.querySelectorAll(".deck-advanced").forEach((details) => {
    details.open = !mobileViewport;
  });
  const studio = $(".mixer-studio");
  const mixer = $(".mixer-center");
  studio.setAttribute("aria-label", "Controladora DJ de dois decks");

  const channels = document.createElement("div");
  channels.className = "mixer-channels";
  const channelA = document.createElement("section");
  channelA.className = "mixer-channel channel-a";
  channelA.setAttribute("aria-label", "Canal 1, Deck A");
  const channelB = document.createElement("section");
  channelB.className = "mixer-channel channel-b";
  channelB.setAttribute("aria-label", "Canal 2, Deck B");
  const meter = $("#mixerLevelMeter");
  meter.querySelector(".output-meter-label").textContent = "VU";
  meter.setAttribute("aria-label", "VU meter master em tempo real");
  channels.append(channelA, meter, channelB);
  mixer.querySelector(".mixer-master-section").after(channels);

  ["A", "B"].forEach((deckName, index) => {
    const deck = $(`.deck-${deckName.toLowerCase()}`);
    const trackControls = deck.querySelector(".deck-track-controls");
    const sourceControls = document.createElement("div");
    sourceControls.className = "deck-source-controls";
    sourceControls.append(deck.querySelector(".deck-track-picker"), deck.querySelector(".deck-local-file"));
    deck.querySelector(".deck-heading").after(sourceControls);

    const topControls = document.createElement("div");
    topControls.className = "deck-top-controls";
    topControls.setAttribute("aria-label", `Controlos superiores do Deck ${deckName}`);
    const loopControls = deck.querySelector(".deck-performance-actions");
    const performanceControls = deck.querySelector(".deck-performance-controls");
    const loopButton = loopControls.querySelector(`#deck${deckName}Loop`);
    const filterButton = loopControls.querySelector(`#deck${deckName}Filter`);
    const syncButton = performanceControls.querySelector(`#deck${deckName}Sync`);
    const inButton = createHardwareButton("IN ADJ.", `deck${deckName}InAdjust`);
    inButton.setAttribute("aria-label", `Marcar o início do loop no Deck ${deckName}`);
    const outButton = createHardwareButton("OUT ADJ.", `deck${deckName}OutAdjust`);
    outButton.setAttribute("aria-label", `Marcar o fim do loop no Deck ${deckName}`);
    const cueLoopButton = createHardwareButton("CUE / LOOP CALL", `deck${deckName}CueLoopCall`);
    const loopCallButton = createHardwareButton("LOOP CALL", `deck${deckName}LoopCall`);
    const vinylButton = createHardwareButton("VINYL", `deck${deckName}VinylMode`);
    vinylButton.setAttribute("aria-pressed", "true");
    $(`#deck${deckName}Platter`).classList.add("is-vinyl-mode");
    loopButton.textContent = "4 BEAT / EXIT";
    loopButton.classList.add("hardware-button");
    filterButton.querySelector("span").textContent = "ACTIVE";
    filterButton.classList.add("hardware-button");
    syncButton.textContent = "BEAT SYNC";
    syncButton.classList.add("hardware-button");

    const pitchRange = document.createElement("div");
    pitchRange.className = "pitch-range-picker";
    pitchRange.setAttribute("role", "group");
    pitchRange.setAttribute("aria-label", `Intervalo de pitch do Deck ${deckName}`);
    const rangeLabel = document.createElement("span");
    rangeLabel.textContent = "TEMPO RANGE";
    pitchRange.append(rangeLabel);
    [6, 10, 16, 25].forEach((range) => {
      const button = createHardwareButton(`${range}%`);
      button.dataset.pitchRange = `${deckName}:${range}`;
      button.setAttribute("aria-pressed", String(range === 10));
      pitchRange.append(button);
    });
    topControls.append(inButton, outButton, loopButton, filterButton, cueLoopButton, loopCallButton, syncButton, vinylButton, pitchRange);
    sourceControls.after(topControls);

    const transport = document.createElement("div");
    transport.className = "deck-transport";
    transport.setAttribute("aria-label", `Transporte do Deck ${deckName}`);
    const deckActions = deck.querySelector(".deck-actions");
    const clearCuesButton = loopControls.querySelector(`#deck${deckName}ClearCues`);
    const cueButton = deckActions.querySelector(`#deck${deckName}Pause`);
    cueButton.classList.add("deck-transport-cue");
    cueButton.setAttribute("aria-label", `Marcar ou voltar ao CUE do Deck ${deckName}`);
    cueButton.querySelector("span").textContent = "CUE";
    const playButton = deckActions.querySelector(`#deck${deckName}Play`);
    playButton.classList.add("deck-transport-play");
    playButton.querySelector("[data-deck-play-label]").textContent = "PLAY";
    const monitorButton = deckActions.querySelector(`#deck${deckName}Monitor`);
    const cueOutputButton = deckActions.querySelector(`#deck${deckName}SelectOutput`);
    [monitorButton, cueOutputButton, clearCuesButton].forEach((button) => button.classList.add("hardware-button"));
    transport.append(cueButton, playButton, monitorButton, cueOutputButton, clearCuesButton);
    deckActions.remove();
    loopControls.remove();

    const performanceRow = document.createElement("div");
    performanceRow.className = "deck-performance-row";
    const padBank = document.createElement("div");
    padBank.className = "pad-bank";
    const padModes = document.createElement("div");
    padModes.className = "pad-mode-select";
    padModes.setAttribute("role", "group");
    padModes.setAttribute("aria-label", `Modo dos pads do Deck ${deckName}`);
    [["hotcue", "HOT CUE"], ["padfx", "PAD FX"], ["beatjump", "BEAT JUMP"], ["sampler", "SAMPLER"]].forEach(([mode, label]) => {
      const button = createHardwareButton(label);
      button.dataset.padMode = `${deckName}:${mode}`;
      button.setAttribute("aria-pressed", String(mode === "hotcue"));
      padModes.append(button);
    });
    const pads = deck.querySelector(".performance-pads");
    pads.setAttribute("aria-label", `Oito pads do Deck ${deckName}`);
    const hint = deck.querySelector(".performance-hint");
    padBank.append(padModes, pads, hint);

    const tempo = document.createElement("aside");
    tempo.className = "deck-tempo";
    tempo.setAttribute("aria-label", `Pitch e BPM do Deck ${deckName}`);
    const bpmLabel = performanceControls.querySelector("label:first-child");
    bpmLabel.firstChild.textContent = "BPM ORIGINAL";
    const pitchLabel = performanceControls.querySelector("label:nth-child(2)");
    tempo.append(bpmLabel, pitchLabel);
    const pitchRangeInput = pitchLabel.querySelector('input[type="range"]');
    pitchRangeInput.min = "0.9";
    pitchRangeInput.max = "1.1";
    pitchRangeInput.setAttribute("aria-label", `Fader de pitch vertical do Deck ${deckName}`);
    const pitchMarkers = document.createElement("div");
    pitchMarkers.className = "pitch-markers";
    pitchMarkers.setAttribute("aria-hidden", "true");
    ["+", "0", "−"].forEach((marker) => {
      const item = document.createElement("span");
      item.textContent = marker;
      pitchMarkers.append(item);
    });
    const pitchActions = document.createElement("div");
    pitchActions.className = "pitch-actions";
    [["up", "+"], ["down", "−"], ["reset", "RESET"]].forEach(([action, label]) => {
      const button = createHardwareButton(label);
      button.dataset.pitchAction = `${deckName}:${action}`;
      button.setAttribute("aria-label", action === "reset" ? `Repor pitch do Deck ${deckName}` : `Pitch bend ${action === "up" ? "mais rápido" : "mais lento"} no Deck ${deckName}`);
      pitchActions.append(button);
    });
    [["backspin", "BACKSPIN"], ["brake", "BRAKE"], ["release", "RELEASE"]].forEach(([action, label]) => {
      const button = createHardwareButton(label);
      button.dataset.platterAction = `${deckName}:${action}`;
      pitchActions.append(button);
    });
    tempo.append(pitchMarkers, pitchActions);
    performanceRow.append(transport, padBank, tempo);
    deck.querySelector(`#audio${deckName}`).after(performanceRow);
    performanceControls.remove();

    const channel = index === 0 ? channelA : channelB;
    const channelHeading = document.createElement("header");
    const channelNumber = document.createElement("span");
    channelNumber.textContent = `CH ${index + 1}`;
    const channelName = document.createElement("strong");
    channelName.textContent = `DECK ${deckName}`;
    channelHeading.append(channelNumber, channelName);
    const equalizer = deck.querySelector(".deck-equalizer");
    const presets = deck.querySelector(".deck-eq-presets");
    const filterControl = deck.querySelector(".deck-filter-control");
    const filterModes = deck.querySelector(".deck-filter-modes");
    const volume = [...deck.querySelectorAll(".range-label")].find((label) => !label.classList.contains("deck-filter-control"));
    volume.classList.add("channel-volume");
    filterControl.classList.add("channel-cfx");
    channel.append(channelHeading, equalizer, filterControl, filterModes, presets, volume);
    const fader = volume.querySelector('input[type="range"]');
    fader.setAttribute("aria-label", `Fader de canal do Deck ${deckName}`);
    const volumeTitle = volume.querySelector(":scope > span");
    const volumeValue = volumeTitle.querySelector("output");
    const volumeLabel = document.createElement("span");
    volumeLabel.className = "channel-volume-label";
    volumeLabel.textContent = `VOLUME ${deckName}`;
    volumeValue.classList.add("channel-volume-value");
    volumeValue.remove();
    volumeTitle.replaceWith(volumeLabel);
    volume.append(volumeValue);
  });

  const masterCueButton = createHardwareButton("MASTER CUE", "masterCueButton");
  masterCueButton.textContent = "MASTER CUE ON";
  masterCueButton.setAttribute("aria-pressed", "true");
  masterCueButton.classList.add("is-active");
  masterCueButton.title = "Alterna apenas a monitoramento local; não altera o áudio enviado aos ouvintes.";
  const consoleHeading = document.createElement("div");
  consoleHeading.className = "mixer-console-heading";
  const mixerTitle = mixer.querySelector(".mixer-center-title");
  const masterSection = mixer.querySelector(".mixer-master-section");
  consoleHeading.append(mixerTitle, masterSection);
  mixer.insertBefore(consoleHeading, channels);
  const masterControls = document.createElement("div");
  masterControls.className = "mixer-master-controls";
  masterControls.append(
    masterCueButton,
    mixer.querySelector(".crossfader-title"),
    mixer.querySelector(".crossfader-label")
  );
  channels.after(masterControls);

  const microphone = $(".microphone-control");
  const microphoneHeading = microphone.querySelector(".microphone-control-heading");
  const muteButton = createHardwareButton("MUTE", "microphoneMuteButton");
  muteButton.setAttribute("aria-pressed", "false");
  microphoneHeading.append(muteButton);
  const microphoneOptions = document.createElement("div");
  microphoneOptions.className = "microphone-options";
  microphoneOptions.append(microphone.querySelector(".microphone-ducking"));
  [["microphoneEcho", "ECHO"], ["microphoneReverb", "REVERB"]].forEach(([id, label]) => {
    const option = document.createElement("label");
    option.className = "microphone-toggle";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.id = id;
    const text = document.createElement("span");
    text.textContent = label;
    option.append(input, text);
    microphoneOptions.append(option);
  });
  microphone.querySelector(".microphone-status").before(microphoneOptions);

  const effects = $(".sound-effects");
  const fxControls = document.createElement("div");
  fxControls.className = "beat-fx-controls";
  const fxLabel = document.createElement("label");
  fxLabel.textContent = "FX SELECT";
  const fxSelect = document.createElement("select");
  fxSelect.id = "beatFxSelect";
  [["horn", "BUZINA"], ["siren", "SIRENE"], ["laser", "LASER"], ["kick", "BUMBO"], ["clap", "CLAP"], ["snare", "SNARE"], ["hihat", "HI-HAT"], ["scratch", "SCRATCH"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    fxSelect.append(option);
  });
  fxLabel.append(fxSelect);
  fxControls.append(fxLabel, createHardwareButton("FX HIT", "beatFxTrigger"), createHardwareButton("FX ON", "beatFxToggle"));
  const fxToggle = fxControls.querySelector("#beatFxToggle");
  fxToggle.setAttribute("aria-pressed", "true");
  fxToggle.classList.add("is-active");
  const effectLevelLabel = document.createElement("label");
  effectLevelLabel.className = "effect-level";
  effectLevelLabel.textContent = "LEVEL";
  const effectLevel = document.createElement("input");
  effectLevel.id = "djEffectLevel";
  effectLevel.type = "range";
  effectLevel.min = "0";
  effectLevel.max = "1.5";
  effectLevel.step = ".01";
  effectLevel.value = ".8";
  effectLevel.setAttribute("aria-label", "Nível dos efeitos DJ");
  effectLevelLabel.append(effectLevel);
  fxControls.append(effectLevelLabel);
  effects.prepend(fxControls);
  const effectButtons = effects.querySelector(".sound-effect-buttons");
  [["clap", "CLAP"], ["snare", "SNARE"], ["hihat", "HI-HAT"], ["scratch", "SCRATCH FX"]].forEach(([effect, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.djEffect = effect;
    const text = document.createElement("span");
    text.textContent = label;
    button.append(text);
    effectButtons.append(button);
  });
  buildGraphicEqualizerPanel();
}

function wireDeck(deckName) {
  const deck = audioDecks[deckName];
  const localFileInput = $(`#deck${deckName}FileInput`);
  wireDeckTrackPicker(deckName);
  Object.entries(deck.eq).forEach(([band, input]) => {
    bindDeckEqControl(deckName, band, input);
    updateDeckEq(deckName, band);
  });
  deck.filterFrequency.addEventListener("input", () => updateDeckFilterFrequency(deckName));
  updateDeckFilterFrequency(deckName);
  document.querySelectorAll(`[data-filter-deck="${deckName}"]`).forEach((button) => {
    button.addEventListener("click", () => setDeckFilterMode(deckName, button.dataset.filterMode));
  });
  $(`#deck${deckName}Filter`).addEventListener("click", () => {
    toggleDeckFilter(deckName).catch((error) => reportError(error, adminNotice, `Filtro do Deck ${deckName}`));
  });
  bindJogWheel(deckName);
  $(`#deck${deckName}Select`).addEventListener("change", async (event) => {
    const track = tracks.find((entry) => entry.id === event.target.value);
    if (!track) return;
    try {
      await setDeckTrack(deckName, track);
      setAdminMessage(`“${track.title}” carregada no Deck ${deckName}.`, "success");
    } catch (error) {
      reportError(error, adminNotice, `Não foi possível carregar o Deck ${deckName}`);
    }
  });
  $(`#deck${deckName}Play`).addEventListener("click", () => {
    const wasPlaying = !deck.audio.paused && !deck.audio.ended;
    if (autoDj) stopAutoDj();
    if (wasPlaying) {
      if (!deck.audio.paused) deck.audio.pause();
      return;
    }
    playDeck(deckName).catch((error) => reportError(error, adminNotice, `Deck ${deckName}`));
  });
  $(`#deck${deckName}Pause`).addEventListener("click", () => {
    if (!deck.audio.src) {
      reportError(new Error(`Clique uma faixa no Deck ${deckName} primeiro.`), adminNotice, "CUE indisponível");
      return;
    }
    if (deck.hotCues[0] === null) {
      deck.hotCues[0] = deck.audio.currentTime;
      saveDeckMeta(deck);
      updateDeckDisplay(deckName);
      return;
    }
    deck.audio.currentTime = deck.hotCues[0];
    deck.audio.pause();
    updateDeckDisplay(deckName);
  });
  $(`#deck${deckName}Monitor`).addEventListener("click", () => {
    toggleCueMonitor(deckName).catch((error) => reportError(error, adminNotice, `Pré-escuta Deck ${deckName}`));
  });
  $(`#deck${deckName}SelectOutput`).addEventListener("click", () => {
    chooseCueOutput(deckName).catch((error) => reportError(error, adminNotice, `Saída CUE Deck ${deckName}`));
  });
  deck.bpm.addEventListener("change", () => updateDeckBpm(deckName));
  deck.pitch.addEventListener("input", () => updatePitchDisplay(deckName));
  $(`#deck${deckName}Sync`).addEventListener("click", () => {
    try {
      syncDeckToOther(deckName);
    } catch (error) {
      reportError(error, adminNotice, `Sync Deck ${deckName}`);
    }
  });
  $(`#deck${deckName}Loop`).addEventListener("click", () => {
    try {
      toggleDeckLoop(deckName);
    } catch (error) {
      reportError(error, adminNotice, `Loop Deck ${deckName}`);
    }
  });
  $(`#deck${deckName}InAdjust`).addEventListener("click", () => {
    try {
      setDeckLoopIn(deckName);
    } catch (error) {
      reportError(error, adminNotice, `IN Deck ${deckName}`);
    }
  });
  $(`#deck${deckName}OutAdjust`).addEventListener("click", () => {
    try {
      setDeckLoopOut(deckName);
    } catch (error) {
      reportError(error, adminNotice, `OUT Deck ${deckName}`);
    }
  });
  $(`#deck${deckName}CueLoopCall`).addEventListener("click", () => {
    callDeckCue(deckName).catch((error) => reportError(error, adminNotice, `CUE Deck ${deckName}`));
  });
  $(`#deck${deckName}LoopCall`).addEventListener("click", () => {
    if (!deck.loopEnabled) {
      reportError(new Error("Ative primeiro o loop para chamar o ponto IN."), adminNotice, `Loop Deck ${deckName}`);
      return;
    }
    deck.audio.currentTime = deck.loopStart;
    if (deck.audio.paused) {
      playDeck(deckName).catch((error) => reportError(error, adminNotice, `Loop Deck ${deckName}`));
    }
  });
  $(`#deck${deckName}VinylMode`).addEventListener("click", (event) => {
    const button = event.currentTarget;
    const enabled = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(enabled));
    button.classList.toggle("is-active", enabled);
    $(`#deck${deckName}Platter`).classList.toggle("is-vinyl-mode", enabled);
  });
  localFileInput.addEventListener("change", () => {
    const file = localFileInput.files[0];
    if (!file) return;
    loadLocalAudioFile(deckName, file)
      .catch((error) => reportError(error, adminNotice, `Não foi possível abrir o áudio no Deck ${deckName}`))
      .finally(() => { localFileInput.value = ""; });
  });
  const deckElement = $(`.deck-${deckName.toLowerCase()}`);
  deckElement.addEventListener("dragover", (event) => {
    if (![...event.dataTransfer.types].includes("Files")) return;
    event.preventDefault();
    deckElement.classList.add("is-file-dragging");
  });
  deckElement.addEventListener("dragleave", (event) => {
    if (!deckElement.contains(event.relatedTarget)) deckElement.classList.remove("is-file-dragging");
  });
  deckElement.addEventListener("drop", (event) => {
    if (![...event.dataTransfer.types].includes("Files")) return;
    event.preventDefault();
    deckElement.classList.remove("is-file-dragging");
    const file = [...event.dataTransfer.files].find((entry) => getAudioMimeType(entry));
    if (!file) {
      setAdminMessage("Arrasta um arquivo de áudio MP3, WAV, M4A, AAC, OGG ou FLAC para o deck.", "error");
      return;
    }
    loadLocalAudioFile(deckName, file)
      .catch((error) => reportError(error, adminNotice, `Não foi possível abrir o áudio no Deck ${deckName}`));
  });
  deck.volume.addEventListener("input", applyMixer);
  deck.seek.addEventListener("input", () => {
    updateRangeProgress(deck.seek);
    if (Number.isFinite(deck.audio.duration) && deck.audio.duration > 0) {
      deck.audio.currentTime = Number(deck.seek.value) / 1000 * deck.audio.duration;
    }
  });
  deck.audio.addEventListener("timeupdate", () => {
    if (deck.loopEnabled && deck.audio.currentTime >= deck.loopEnd) deck.audio.currentTime = deck.loopStart;
    updateDeckDisplay(deckName);
  });
  deck.audio.addEventListener("loadedmetadata", () => updateDeckDisplay(deckName));
  deck.audio.addEventListener("durationchange", () => updateDeckDisplay(deckName));
  deck.audio.addEventListener("play", () => {
    updateDeckDisplay(deckName);
    renderPlaylist();
  });
  deck.audio.addEventListener("error", () => {
    if (deck.audio.dataset.localFile !== "true") return;
    setAdminMessage("O navegador não conseguiu reproduzir este arquivo. Tente MP3, WAV, M4A ou OGG.", "error");
  });
  deck.audio.addEventListener("pause", () => {
    updateDeckDisplay(deckName);
    renderPlaylist();
    if (deckName === currentDeck) announceDeck(deckName, false);
  });
  deck.audio.addEventListener("ended", () => {
    updateDeckDisplay(deckName);
    renderPlaylist();
    if (autoDj && deckName === currentDeck) {
      nextAutoDjTrack().catch((error) => {
        stopAutoDj();
        reportError(error, adminNotice, "Auto DJ parou");
      });
    } else if (deckName === currentDeck) {
      announceDeck(deckName, false);
    }
  });
  cueAudioElements[deckName].addEventListener("ended", () => {
    $(`#deck${deckName}Monitor`).textContent = "Pré-escuta";
    $(`#deck${deckName}Monitor`).setAttribute("aria-pressed", "false");
  });
  $(`#deck${deckName}ClearCues`).addEventListener("click", () => clearDeckHotCues(deckName));
}

function updateNetworkState() {
  const offline = !navigator.onLine;
  $("#offlineState").textContent = offline ? "OFFLINE" : "ONLINE";
  $("#offlineState").classList.toggle("is-offline", offline);
  if (offline) {
    setConnection("Sem conexão à Internet. O Auto DJ só consegue reproduzir músicas descarregadas neste navegador.", "error");
    restoreOfflinePlaylist();
  } else if (client) {
    setConnection("Conexão à Internet disponível. Restabelecendo conexão com o banco de dados…");
    client.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      return handleSession(data.session);
    }).then(() => {
      return syncOfflinePlaybackLogs();
    }).then(() => {
      setConnection("Ligado ao chat, à lista de reprodução e à banco de dados.", "success");
    }).catch((error) => reportError(error, connectionMessage, "Falha ao restabelecer a conexão com o Supabase"));
  }
}

async function initializeOnline() {
  const url = config.supabaseUrl || "";
  const key = config.supabaseAnonKey || "";
  if (!window.supabase || !url.startsWith("https://") || key.length < 20 || key.includes("YOUR_")) {
    setConnection("O Supabase ainda não está configurado. Consulta SETUP.md para ativar o início de sessão com Google, os DJs, a transmissão, o chat e a biblioteca.", "error");
    $("#chatInput").disabled = true;
    $("#chatForm").querySelector(".chat-submit").disabled = true;
    emojiToggle.disabled = true;
    await restoreOfflinePlaylist();
    return;
  }

  client = window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  try {
    await loadPublicData();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    await handleSession(data.session);
    subscribeToProfileChanges();
    subscribeToChanges();
    client.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        handleAuthStateChange(session)
          .catch((authError) => {
            const migrationHint = getAdminToolsMigrationHint(authError);
            if (migrationHint) setConnection(migrationHint, "error");
            else reportError(authError, connectionMessage, "Falha ao atualizar a presença da conta");
          });
      }, 0);
    });
    setConnection("Ligado. O chat e a contagem de ouvintes estão ativos.", "success");
  } catch (error) {
    const migrationHint = getAdminToolsMigrationHint(error);
    if (migrationHint) setConnection(migrationHint, "error");
    else reportError(error, connectionMessage, "Falha ao conectar ao Supabase");
    await restoreOfflinePlaylist();
  }
}

googleLogin.addEventListener("click", () => {
  signInWithGoogle().catch((error) => reportError(error, connectionMessage, "Falha ao iniciar sessão com Google"));
});
logoutButton.addEventListener("click", signOut);
chatForm.addEventListener("submit", sendChatMessage);
profileForm.addEventListener("submit", saveProfile);
$("#liveSettingsForm").addEventListener("submit", saveStreamSettings);
$("#uploadForm").addEventListener("submit", (event) => {
  saveTrack(event).catch((error) => reportError(error, $("#uploadNotice"), "Não foi possível salvar a faixa"));
});
$("#cancelTrackEditButton").addEventListener("click", resetTrackEditor);
playlistOwnerSelect.addEventListener("change", () => {
  if (autoDj) {
    playlistOwnerSelect.value = selectedPlaylistView;
    setAdminMessage("Pare o Auto DJ antes de trocar a playlist em reprodução.", "error");
    return;
  }
  selectedPlaylistView = playlistOwnerSelect.value === "other" ? "other" : "mine";
  localStorage.setItem("dj-live-playlist-view", selectedPlaylistView);
  syncSelectedPlaylist();
  if (hostingLive) {
    updateRoomPresence().catch((error) => reportError(error, roomNotice, "Não foi possível atualizar a playlist ao vivo"));
    const trackState = currentTrackState();
    sendRoomSignal({
      type: "track-state",
      from: localPeerId,
      title: trackState.title,
      deck: trackState.deck,
      playing: trackState.playing,
      autoDj: trackState.autoDj,
      artworkUrl: trackState.artworkUrl,
      djName: getActiveDjName(),
      playlistOwnerId: selectedPlaylistOwnerId
    }).catch((error) => reportError(error, roomNotice, "Não foi possível atualizar a playlist ao vivo"));
    loadPublicUpcoming().catch((error) => reportPublicRadioError(error, "Não foi possível atualizar a próxima música"));
  }
});
trackSearchInput.addEventListener("input", renderLibrary);
trackOwnerFilter.addEventListener("change", renderLibrary);
playlistSearchInput.addEventListener("input", renderPlaylist);
$("#djAdminList").addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const editButton = event.target.closest("[data-edit-dj-admin]");
  if (editButton) {
    editDjAdmin(editButton.dataset.editDjAdmin, editButton.dataset.currentDjUsername)
      .catch((error) => reportError(error, adminNotice, "Não foi possível editar o DJ"));
    return;
  }
});
$("#songRequestForm").addEventListener("submit", (event) => {
  submitSongRequest(event).catch((error) => reportError(error, $("#songRequestNotice"), "Não foi possível enviar o pedido"));
});
$("#djScheduleForm").addEventListener("submit", (event) => {
  saveDjSchedule(event).catch((error) => reportError(error, adminNotice, "Não foi possível salvar o horário"));
});
$("#adminScheduleList").addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-remove-schedule]");
  if (button) {
    removeDjSchedule(button.dataset.removeSchedule)
      .catch((error) => reportError(error, adminNotice, "Não foi possível remover o horário"));
  }
});
$("#adminSongRequests").addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-request-id]");
  if (button) {
    updateSongRequestStatus(button.dataset.requestId, button.dataset.requestStatus)
      .catch((error) => reportError(error, adminNotice, "Não foi possível atualizar o pedido"));
  }
});
$("#localRecordingList").addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-delete-recording]");
  if (button) {
    deleteOfflineRecording(Number(button.dataset.deleteRecording))
      .then(loadLocalRecordings)
      .catch((error) => reportError(error, $("#recordingStatus"), "Não foi possível apagar a gravação"));
  }
});
$("#recordMixButton").addEventListener("click", () => {
  toggleEmissionRecording().catch((error) => reportError(error, $("#recordingStatus"), "Não foi possível gravar"));
});
document.querySelectorAll("[data-radio-reaction]").forEach((button) => {
  button.addEventListener("click", () => {
    sendRadioReaction(button.dataset.radioReaction)
      .catch((error) => reportError(error, roomNotice, "Não foi possível enviar a reação"));
  });
});
$("#liveListenerToggle").addEventListener("click", () => {
  const media = getViewerMediaElement();
  const action = media.paused ? media.play() : Promise.resolve(media.pause());
  Promise.resolve(action)
    .then(() => {
      updateLiveListenerControls();
      setMessage(roomNotice, media.paused ? "A transmissão está em pausa." : "Ouvindo a transmissão ao vivo.", "success");
    })
    .catch((error) => reportError(error, roomNotice, "Não foi possível controlar a transmissão"));
});
$("#liveListenerVolume").addEventListener("input", (event) => {
  const volume = Number(event.currentTarget.value);
  updateRangeProgress(event.currentTarget);
  $("#viewerAudio").volume = volume;
  $("#viewerVideo").volume = volume;
});
["play", "pause", "ended"].forEach((eventName) => {
  $("#viewerAudio").addEventListener(eventName, updateLiveListenerControls);
  $("#viewerVideo").addEventListener(eventName, updateLiveListenerControls);
});
$("#audienceBanForm").addEventListener("submit", (event) => {
  saveUserBan(event).catch((error) => reportError(error, adminNotice, "Não foi possível bloquear a conta"));
});
$("#cancelBanButton").addEventListener("click", () => { $("#audienceBanForm").hidden = true; });
audienceList.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const banButton = event.target.closest("[data-ban-audience-user]");
  if (banButton) {
    renderBanForm(banButton.dataset.banAudienceUser, banButton.dataset.banAudienceName);
    return;
  }
  const removeButton = event.target.closest("[data-remove-audience]");
  if (removeButton) {
    removeAudience(removeButton.dataset.removeAudience)
      .catch((error) => reportError(error, adminNotice, "Não foi possível remover o espectador"));
  }
});
activeBansList.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-unban-id]");
  if (button) {
    revokeUserBan(button.dataset.unbanId)
      .catch((error) => reportError(error, adminNotice, "Não foi possível desbloquear a conta"));
  }
});
$("#djAdminForm").addEventListener("submit", (event) => {
  addDjAdmin(event).catch((error) => reportError(error, adminNotice, "Não foi possível autorizar a conta DJ"));
});
djAdminList.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-remove-dj-admin]");
  if (button) {
    revokeDjAdmin(button.dataset.removeDjAdmin)
      .catch((error) => reportError(error, adminNotice, "Não foi possível revogar o acesso DJ"));
  }
});
chatMessages.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const banButton = event.target.closest("[data-ban-chat-user]");
  if (banButton) {
    renderBanForm(banButton.dataset.banChatUser, banButton.dataset.banChatName);
    return;
  }
  const button = event.target.closest("[data-delete-chat-message]");
  if (button) {
    deleteChatMessage(button.dataset.deleteChatMessage)
      .catch((error) => reportError(error, adminNotice, "Não foi possível apagar a mensagem"));
  }
});
$("#refreshActivityButton").addEventListener("click", () => {
  loadAdminActivity().catch((error) => reportError(error, adminNotice, "Não foi possível atualizar as estatísticas"));
});
activeDjSelect.addEventListener("change", () => {
  const djName = getActiveDjName();
  localStorage.setItem(activeDjStorageKey, djName);
  if (hostingLive) {
    liveDjName = djName;
    renderLiveState(true, djName);
    updateRoomPresence().catch((error) => reportError(error, roomNotice, "Não foi possível atualizar o nome do DJ ao vivo"));
    const trackState = currentTrackState();
    renderNowPlaying(trackState.title, trackState.deck, trackState.playing, trackState.autoDj, djName, trackState.artworkUrl);
    sendRoomSignal({
      type: "track-state",
      from: localPeerId,
      title: trackState.title,
      deck: trackState.deck,
      playing: trackState.playing,
      autoDj: trackState.autoDj,
      artworkUrl: trackState.artworkUrl,
      djName,
      playlistOwnerId: selectedPlaylistOwnerId
    }).catch((error) => reportError(error, roomNotice, "Não foi possível atualizar o DJ ao vivo"));
  } else {
    liveDjName = djName;
  }
  if (isAdmin) {
    logAdminAction("Selecionou o DJ ao comando", { selected_dj: djName })
      .catch((error) => reportError(error, adminNotice, "Não foi possível registar o DJ"));
  }
});
buildPhysicalConsole();
updateMicrophoneState();
document.querySelectorAll("[data-graphic-eq]").forEach((input) => {
  const [deckName, bandIndex] = input.dataset.graphicEq.split(":");
  input.addEventListener("input", () => {
    const deck = audioDecks[deckName];
    if (deck.graphicEqPreset) {
      deck.graphicEqPreset = null;
      deck.graphicEqPresetValues = null;
      syncGraphicEqPreset(deckName);
    }
    updateGraphicEq(deckName, Number(bandIndex));
  });
  input.addEventListener("change", () => saveDeckMeta(audioDecks[deckName]));
});
document.querySelectorAll("[data-graphic-eq-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const [deckName, action] = button.dataset.graphicEqAction.split(":");
    try {
      if (action === "reset") resetGraphicEq(deckName);
      else toggleGraphicEqMuffle(deckName);
    } catch (error) {
      reportError(error, adminNotice, "Equalizador gráfico");
    }
  });
});
$("#crossfader").addEventListener("input", applyMixer);
$("#masterVolume").addEventListener("input", applyMixer);
$("#microphoneButton").addEventListener("click", () => {
  toggleMicrophone().catch((error) => reportError(error, $("#microphoneStatus"), "Microfone indisponível"));
});
$("#microphoneMonitorButton").addEventListener("click", () => {
  if (!microphoneStream) return;
  microphoneMonitorEnabled = !microphoneMonitorEnabled;
  updateMicrophoneState();
});
$("#microphoneVolume").addEventListener("input", (event) => {
  const volume = Number(event.currentTarget.value);
  $("#microphoneVolumeValue").textContent = `${Math.round(volume * 100)}%`;
  updateRangeProgress(event.currentTarget);
  if (microphoneGainNode && audioContext) {
    microphoneGainNode.gain.setTargetAtTime(microphoneMuted ? 0 : volume, audioContext.currentTime, .04);
  }
});
$("#musicDucking").addEventListener("change", updateMicrophoneState);
$("#microphoneMuteButton").addEventListener("click", () => {
  microphoneMuted = !microphoneMuted;
  if (microphoneGainNode && audioContext) {
    microphoneGainNode.gain.setTargetAtTime(
      microphoneMuted ? 0 : Number($("#microphoneVolume").value),
      audioContext.currentTime,
      .025
    );
  }
  updateMicrophoneEffects();
  updateMicrophoneState();
});
$("#microphoneEcho").addEventListener("change", updateMicrophoneEffects);
$("#microphoneReverb").addEventListener("change", updateMicrophoneEffects);
profilePhotoFile.addEventListener("change", updateProfilePhotoPreview);
profileAvatarUrl.addEventListener("input", () => {
  profilePhotoFile.value = "";
  updateProfilePhotoPreview();
});
liveEmojiPicker.addEventListener("emoji-click", (event) => {
  const emoji = event.detail && event.detail.unicode;
  if (!emoji) return;
  const start = chatInput.selectionStart ?? chatInput.value.length;
  const end = chatInput.selectionEnd ?? start;
  chatInput.setRangeText(emoji, start, end, "end");
  chatInput.dispatchEvent(new Event("input", { bubbles: true }));
  chatInput.focus({ preventScroll: true });
  closeLiveEmojiPanel();
});
emojiToggle.addEventListener("click", () => {
  const isOpening = emojiPanel.hidden;
  emojiPanel.hidden = !isOpening;
  emojiToggle.setAttribute("aria-expanded", String(isOpening));
  if (isOpening) chatInput.focus({ preventScroll: true });
});
document.addEventListener("click", (event) => {
  if (event.target instanceof Element && !event.target.closest(".chat-composer")) closeLiveEmojiPanel();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeLiveEmojiPanel();
});
$("#startLiveButton").addEventListener("click", () => {
  startDjLive().catch((error) => reportError(error, roomNotice, "Não foi possível entrar ao vivo"));
});
$("#stopLiveButton").addEventListener("click", () => {
  stopDjLive().catch((error) => reportError(error, roomNotice, "Não foi possível terminar a live"));
});
window.addEventListener("pagehide", () => {
  stopMicrophone();
  stopEmissionRecording();
});
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-dj-effect]");
  if (button) playDjEffect(button.dataset.djEffect).catch((error) => reportError(error, adminNotice, "Efeito indisponível"));
});
const trackDropZone = $("#trackDropZone");
const trackFileInput = $("#trackFileInput");
trackDropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  trackDropZone.classList.add("is-dragging");
});
trackDropZone.addEventListener("dragleave", (event) => {
  if (!trackDropZone.contains(event.relatedTarget)) trackDropZone.classList.remove("is-dragging");
});
trackDropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  trackDropZone.classList.remove("is-dragging");
  const file = [...event.dataTransfer.files].find((entry) => getAudioMimeType(entry));
  if (!file) {
    setMessage($("#uploadNotice"), "Arrasta um arquivo de áudio válido (MP3, WAV, M4A, OGG ou FLAC).", "error");
    return;
  }
  const transfer = new DataTransfer();
  transfer.items.add(file);
  trackFileInput.files = transfer.files;
  trackDropZone.querySelector("span").textContent = `Selecionado: ${file.name}`;
  setMessage($("#uploadNotice"), "Arquivo pronto para salvar na biblioteca partilhada.");
});
trackFileInput.addEventListener("change", () => {
  const file = trackFileInput.files[0];
  if (file) trackDropZone.querySelector("span").textContent = `Selecionado: ${file.name}`;
});

document.querySelectorAll(".live-page select:not([hidden])").forEach(enhanceCustomSelect);
wireDeck("A");
wireDeck("B");
document.querySelectorAll("[data-hot-cue]").forEach((button) => {
  button.addEventListener("click", (event) => {
    const [deckName, padNumber] = button.dataset.hotCue.split(":");
    triggerPerformancePad(deckName, Number(padNumber) - 1, event)
      .catch((error) => reportError(error, adminNotice, "Pad indisponível"));
  });
});
document.querySelectorAll("[data-pad-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    const [deckName, mode] = button.dataset.padMode.split(":");
    audioDecks[deckName].padMode = mode;
    updatePerformancePads(deckName);
  });
});
document.querySelectorAll("[data-pitch-range]").forEach((button) => {
  button.addEventListener("click", () => {
    const [deckName, range] = button.dataset.pitchRange.split(":");
    try {
      setPitchRange(deckName, Number(range));
      saveDeckMeta(audioDecks[deckName]);
    } catch (error) {
      reportError(error, adminNotice, "Intervalo de pitch");
    }
  });
});
document.querySelectorAll("[data-pitch-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const [deckName, action] = button.dataset.pitchAction.split(":");
    if (action === "reset") {
      audioDecks[deckName].pitch.value = "1";
      updatePitchDisplay(deckName);
      return;
    }
    applyPitchBend(deckName, action === "up" ? 1 : -1);
  });
});
document.querySelectorAll("[data-platter-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const [deckName, action] = button.dataset.platterAction.split(":");
    try {
      applyPlatterAction(deckName, action);
    } catch (error) {
      reportError(error, adminNotice, `${action} Deck ${deckName}`);
    }
  });
});
document.querySelectorAll("[data-eq-preset]").forEach((button) => {
  button.addEventListener("click", () => {
    const [deckName, presetName] = button.dataset.eqPreset.split(":");
    try {
      toggleDeckEqPreset(deckName, presetName);
    } catch (error) {
      reportError(error, adminNotice, "Padrão sonora indisponível");
    }
  });
});
document.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest(".deck-track-picker")) return;
  closeDeckTrackPicker("A");
  closeDeckTrackPicker("B");
});
document.querySelectorAll('.live-page input[type="range"]').forEach(updateRangeProgress);

$("#autoDjButton").addEventListener("click", () => {
  if (autoDj) {
    stopAutoDj();
    return;
  }
  startAutoDj().catch((error) => reportError(error, adminNotice, "Não foi possível iniciar o Auto DJ"));
});
$("#nextTrackButton").addEventListener("click", () => {
  if (!autoDj) {
    setAdminMessage("Inicie o Auto DJ para avançar automaticamente pela playlist.", "error");
    return;
  }
  nextAutoDjTrack().catch((error) => reportError(error, adminNotice, "Não foi possível avançar a faixa"));
});
$("#restartPlaylistButton").addEventListener("click", () => {
  startAutoDj().catch((error) => reportError(error, adminNotice, "Não foi possível reiniciar a playlist"));
});
$("#masterCueButton").addEventListener("click", (event) => {
  localMonitorEnabled = !localMonitorEnabled;
  if (localMonitorGainNode && audioContext) {
    localMonitorGainNode.gain.setTargetAtTime(localMonitorEnabled ? 1 : 0, audioContext.currentTime, .025);
  }
  event.currentTarget.setAttribute("aria-pressed", String(localMonitorEnabled));
  event.currentTarget.classList.toggle("is-active", localMonitorEnabled);
  event.currentTarget.textContent = localMonitorEnabled ? "MASTER CUE ON" : "MASTER CUE";
});
$("#djEffectLevel").addEventListener("input", (event) => {
  updateRangeProgress(event.currentTarget);
  if (djEffectsGainNode && audioContext && djEffectsEnabled) {
    djEffectsGainNode.gain.setTargetAtTime(Number(event.currentTarget.value), audioContext.currentTime, .025);
  }
});
$("#beatFxToggle").addEventListener("click", (event) => {
  djEffectsEnabled = !djEffectsEnabled;
  if (djEffectsGainNode && audioContext) {
    djEffectsGainNode.gain.setTargetAtTime(
      djEffectsEnabled ? Number($("#djEffectLevel").value) : 0,
      audioContext.currentTime,
      .025
    );
  }
  event.currentTarget.textContent = djEffectsEnabled ? "FX ON" : "FX OFF";
  event.currentTarget.setAttribute("aria-pressed", String(djEffectsEnabled));
  event.currentTarget.classList.toggle("is-active", djEffectsEnabled);
});
$("#beatFxTrigger").addEventListener("click", () => {
  playDjEffect($("#beatFxSelect").value).catch((error) => reportError(error, adminNotice, "Efeito indisponível"));
});

window.addEventListener("online", updateNetworkState);
window.addEventListener("offline", updateNetworkState);

renderLiveTitle("Dario & Slash na mesa");
renderLiveState(false);
loadLocalRecordings().catch((error) => reportError(error, $("#recordingStatus"), "Não foi possível carregar as gravações"));

if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./live-sw.js")
    .catch((error) => setConnection(`Cache offline indisponível: ${error.message}`, "error"));
}

initializeOnline();
updateNetworkState();

const scrollProgress = $("#scrollProgress");
function updateScrollChrome() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
  scrollProgress.style.transform = `scaleX(${progress})`;
}
window.addEventListener("scroll", updateScrollChrome, { passive: true });
window.addEventListener("resize", updateScrollChrome);
updateScrollChrome();
