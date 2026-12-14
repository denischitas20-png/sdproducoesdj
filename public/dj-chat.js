(() => {
  "use strict";

  const BUCKET = "dj-chat-media";
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
  const MAX_RECORDING_MS = 120000;
  const emojis = ["😀", "😂", "😍", "😎", "🤩", "🥳", "😇", "🤝", "👍", "👏", "🙏", "💪", "🔥", "❤️", "🧡", "💯", "🎧", "🎵", "🎶", "🎤", "📻", "🪩", "✨", "🎉"];
  const $ = (selector) => document.querySelector(selector);
  const section = $("#adminChat");
  if (!section) return;

  const list = $("#djPrivateChatMessages");
  const form = $("#djPrivateChatForm");
  const input = $("#djPrivateChatInput");
  const sendButton = $("#djPrivateChatSend");
  const emojiButton = $("#djEmojiButton");
  const emojiPanel = $("#djEmojiPanel");
  const emojiGrid = $("#djEmojiGrid");
  const photoButton = $("#djPhotoButton");
  const photoInput = $("#djPhotoInput");
  const voiceButton = $("#djVoiceButton");
  const voiceStatus = $("#djVoiceStatus");
  const attachmentPreview = $("#djAttachmentPreview");
  const notice = $("#djChatNotice");
  const connection = $("#djChatConnection");

  let client = null;
  let user = null;
  let profile = null;
  let channel = null;
  let active = false;
  let generation = 0;
  let sending = false;
  let pendingImage = null;
  let pendingAudio = null;
  let pendingImageUrl = "";
  let pendingAudioUrl = "";
  let recorder = null;
  let recordingStream = null;
  let recordingChunks = [];
  let recordingTimer = 0;
  let recordingStartedAt = 0;
  let keepRecording = false;
  const renderedIds = new Set();

  function setNotice(message, kind = "") {
    notice.textContent = message;
    notice.classList.remove("is-error", "is-success");
    if (kind) notice.classList.add(`is-${kind}`);
  }

  function setConnection(message, online = false) {
    connection.textContent = message;
    connection.classList.toggle("is-online", online);
  }

  function friendlyError(error, fallback) {
    const detail = `${error && error.message || ""} ${error && error.details || ""}`.toLowerCase();
    if (detail.includes("dj_private_messages")) {
      return "O chat precisa ser ativado: execute o arquivo dj-chat-setup.sql no SQL Editor do Supabase.";
    }
    if (detail.includes("bucket") || detail.includes("dj-chat-media")) {
      return "Crie o bucket privado dj-chat-media no menu Storage do Supabase e execute dj-chat-setup.sql.";
    }
    return `${fallback}: ${error && error.message || String(error)}`;
  }

  function safeImageUrl(value) {
    try {
      const url = new URL(value || "");
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const today = new Date().toDateString() === date.toDateString();
    return date.toLocaleString("pt-BR", today
      ? { hour: "2-digit", minute: "2-digit" }
      : { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }

  function setAvatar(element, url, name) {
    element.replaceChildren();
    const safeUrl = safeImageUrl(url);
    if (safeUrl) {
      const image = document.createElement("img");
      image.src = safeUrl;
      image.alt = "";
      image.addEventListener("error", () => {
        element.textContent = (name || "D").charAt(0).toUpperCase();
      }, { once: true });
      element.append(image);
    } else {
      element.textContent = (name || "D").charAt(0).toUpperCase();
    }
  }

  async function hydrateMedia(item, message, ticket) {
    const loading = item.querySelector(".dj-chat-media-loading");
    try {
      const { data, error } = await client.storage.from(BUCKET).createSignedUrl(message.media_path, 3600);
      if (error) throw error;
      if (ticket !== generation || !item.isConnected) return;
      const target = item.querySelector("[data-media-target]");
      if (message.message_type === "image") {
        const link = document.createElement("a");
        link.className = "dj-chat-photo";
        link.href = data.signedUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", "Abrir foto em tamanho maior");
        const image = document.createElement("img");
        image.src = data.signedUrl;
        image.alt = `Foto enviada por ${message.display_name || "DJ"}`;
        image.loading = "lazy";
        link.append(image);
        target.replaceChildren(link);
      } else {
        const audio = document.createElement("audio");
        audio.className = "dj-chat-audio";
        audio.controls = true;
        audio.preload = "metadata";
        audio.src = data.signedUrl;
        target.replaceChildren(audio);
      }
    } catch (error) {
      if (loading && item.isConnected) loading.textContent = friendlyError(error, "Não foi possível abrir a mídia");
    }
  }

  function removeMessage(id) {
    const key = String(id);
    renderedIds.delete(key);
    list.querySelector(`[data-message-id="${CSS.escape(key)}"]`)?.remove();
    if (!list.querySelector(".dj-chat-message")) renderEmpty();
  }

  function renderEmpty() {
    list.replaceChildren();
    const empty = document.createElement("li");
    empty.className = "dj-chat-empty";
    empty.textContent = "Nenhuma conversa ainda. Envie a primeira mensagem, foto ou áudio para os DJs.";
    list.append(empty);
  }

  function appendMessage(message, scroll = true) {
    if (!message || !message.id || renderedIds.has(String(message.id))) return;
    list.querySelector(".dj-chat-empty")?.remove();
    const id = String(message.id);
    renderedIds.add(id);
    const ticket = generation;
    const own = user && message.user_id === user.id;
    const item = document.createElement("li");
    item.className = `dj-chat-message${own ? " is-own" : ""}`;
    item.dataset.messageId = id;

    const avatar = document.createElement("span");
    avatar.className = "dj-chat-avatar";
    setAvatar(avatar, message.avatar_url, message.display_name);

    const bubble = document.createElement("div");
    bubble.className = "dj-chat-bubble";
    const meta = document.createElement("div");
    meta.className = "dj-chat-meta";
    const name = document.createElement("span");
    name.className = "dj-chat-name";
    name.textContent = message.display_name || "DJ";
    const time = document.createElement("time");
    time.className = "dj-chat-time";
    time.dateTime = message.created_at || "";
    time.textContent = formatTime(message.created_at);
    meta.append(name, time);

    if (own) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "dj-chat-delete";
      remove.dataset.deleteMessage = id;
      remove.textContent = "Apagar";
      remove.setAttribute("aria-label", "Apagar esta mensagem");
      meta.append(remove);
    }

    bubble.append(meta);
    if (message.message) {
      const text = document.createElement("p");
      text.className = "dj-chat-text";
      text.textContent = message.message;
      bubble.append(text);
    }

    if (message.media_path) {
      const mediaTarget = document.createElement("div");
      mediaTarget.dataset.mediaTarget = "";
      const loading = document.createElement("span");
      loading.className = "dj-chat-media-loading";
      loading.textContent = message.message_type === "image" ? "Carregando foto…" : "Carregando áudio…";
      mediaTarget.append(loading);
      bubble.append(mediaTarget);
    }

    item.append(avatar, bubble);
    list.append(item);
    if (scroll) list.scrollTop = list.scrollHeight;
    if (message.media_path) hydrateMedia(item, message, ticket);
  }

  function updateControls() {
    const disabled = !active || sending;
    input.disabled = disabled;
    sendButton.disabled = disabled;
    emojiButton.disabled = disabled;
    photoButton.disabled = disabled;
    voiceButton.disabled = disabled || sending;
    sendButton.textContent = sending ? "Enviando…" : "Enviar";
  }

  async function loadHistory(ticket) {
    setConnection("Carregando conversa…");
    const { data, error } = await client
      .from("dj_private_messages")
      .select("id,user_id,display_name,avatar_url,message,message_type,media_path,media_mime,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (ticket !== generation) return;
    if (error) {
      renderEmpty();
      setNotice(friendlyError(error, "Não foi possível carregar o chat"), "error");
      setConnection("Configuração pendente");
      return;
    }
    renderedIds.clear();
    list.replaceChildren();
    if (!data.length) renderEmpty();
    else data.reverse().forEach((message) => appendMessage(message, false));
    list.scrollTop = list.scrollHeight;
    setNotice("Histórico salvo. Somente contas DJ autorizadas podem ver esta conversa.");
  }

  function subscribe(ticket) {
    channel = client.channel(`dj-private-chat-${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dj_private_messages" }, (payload) => {
        if (ticket === generation) appendMessage(payload.new);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "dj_private_messages" }, (payload) => {
        if (ticket === generation) removeMessage(payload.old.id);
      })
      .subscribe((status) => {
        if (ticket !== generation) return;
        if (status === "SUBSCRIBED") setConnection("Tempo real ativo", true);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setConnection("Reconectando…");
        }
      });
  }

  function clearAttachment() {
    pendingImage = null;
    pendingAudio = null;
    photoInput.value = "";
    if (pendingImageUrl) URL.revokeObjectURL(pendingImageUrl);
    if (pendingAudioUrl) URL.revokeObjectURL(pendingAudioUrl);
    pendingImageUrl = "";
    pendingAudioUrl = "";
    attachmentPreview.hidden = true;
    attachmentPreview.replaceChildren();
  }

  function showAttachmentPreview() {
    attachmentPreview.replaceChildren();
    attachmentPreview.hidden = false;
    if (pendingImage) {
      const image = document.createElement("img");
      image.src = pendingImageUrl;
      image.alt = "Foto pronta para enviar";
      attachmentPreview.append(image);
    } else if (pendingAudio) {
      const audio = document.createElement("audio");
      audio.src = pendingAudioUrl;
      audio.controls = true;
      attachmentPreview.append(audio);
    }
    const label = document.createElement("span");
    label.textContent = pendingImage ? "Foto pronta. Você pode escrever uma legenda." : "Áudio pronto. Ouça antes de enviar.";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "button button-ghost";
    cancel.id = "djCancelAttachment";
    cancel.textContent = "Cancelar anexo";
    cancel.addEventListener("click", clearAttachment);
    attachmentPreview.append(label, cancel);
  }

  function selectPhoto(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      photoInput.value = "";
      setNotice("Escolha uma foto JPG, PNG ou WebP.", "error");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      photoInput.value = "";
      setNotice("A foto deve ter no máximo 5 MB.", "error");
      return;
    }
    clearAttachment();
    pendingImage = file;
    pendingImageUrl = URL.createObjectURL(file);
    showAttachmentPreview();
    setNotice("Foto pronta para enviar.");
    input.focus();
  }

  function randomId() {
    return window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  async function uploadAttachment() {
    const attachment = pendingAudio || pendingImage;
    if (!attachment) return null;
    if (pendingAudio && pendingAudio.size > MAX_AUDIO_BYTES) {
      throw new Error("O áudio deve ter no máximo 10 MB. Grave uma mensagem mais curta.");
    }
    const isAudio = Boolean(pendingAudio);
    const extension = isAudio
      ? (attachment.type.includes("ogg") ? "ogg" : attachment.type.includes("mp4") ? "m4a" : "webm")
      : (attachment.type === "image/png" ? "png" : attachment.type === "image/webp" ? "webp" : "jpg");
    const path = `${user.id}/${randomId()}.${extension}`;
    const { error } = await client.storage.from(BUCKET).upload(path, attachment, {
      contentType: attachment.type || (isAudio ? "audio/webm" : "image/jpeg"),
      upsert: false
    });
    if (error) throw error;
    return { path, mime: attachment.type, type: isAudio ? "audio" : "image" };
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!active || sending) return;
    const text = input.value.trim();
    if (!text && !pendingImage && !pendingAudio) {
      setNotice("Escreva uma mensagem ou escolha uma foto ou áudio.", "error");
      input.focus();
      return;
    }
    sending = true;
    updateControls();
    setNotice("Enviando…");
    let uploaded = null;
    try {
      uploaded = await uploadAttachment();
      const { data, error } = await client.from("dj_private_messages").insert({
        user_id: user.id,
        display_name: (profile.display_name || user.email || "DJ").slice(0, 64),
        avatar_url: safeImageUrl(profile.avatar_url) || null,
        message: text,
        message_type: uploaded ? uploaded.type : "text",
        media_path: uploaded ? uploaded.path : null,
        media_mime: uploaded ? uploaded.mime : null
      }).select("id,user_id,display_name,avatar_url,message,message_type,media_path,media_mime,created_at").single();
      if (error) throw error;
      appendMessage(data);
      input.value = "";
      clearAttachment();
      emojiPanel.hidden = true;
      emojiButton.setAttribute("aria-expanded", "false");
      setNotice("Mensagem enviada.", "success");
    } catch (error) {
      if (uploaded) await client.storage.from(BUCKET).remove([uploaded.path]).catch(() => {});
      setNotice(friendlyError(error, "Não foi possível enviar"), "error");
    } finally {
      sending = false;
      updateControls();
      input.focus();
    }
  }

  function recordingMimeType() {
    const options = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    return options.find((type) => window.MediaRecorder?.isTypeSupported(type)) || "";
  }

  function updateRecordingTimer() {
    if (!recorder || recorder.state !== "recording") return;
    const elapsed = Date.now() - recordingStartedAt;
    const seconds = Math.floor(elapsed / 1000);
    voiceStatus.textContent = `Gravando ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} · toque no microfone para parar (máx. 2:00)`;
    if (elapsed >= MAX_RECORDING_MS) stopRecording(true);
  }

  function stopTracks() {
    recordingStream?.getTracks().forEach((track) => track.stop());
    recordingStream = null;
  }

  function stopRecording(keep) {
    keepRecording = keep;
    window.clearInterval(recordingTimer);
    recordingTimer = 0;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      stopTracks();
    }
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setNotice("Este navegador não consegue gravar áudio. Você ainda pode enviar texto e fotos.", "error");
      return;
    }
    clearAttachment();
    try {
      recordingStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      recordingChunks = [];
      keepRecording = false;
      const mimeType = recordingMimeType();
      recorder = new MediaRecorder(recordingStream, mimeType ? { mimeType } : undefined);
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size) recordingChunks.push(event.data);
      });
      recorder.addEventListener("stop", () => {
        const shouldKeep = keepRecording && active;
        const type = recorder.mimeType || "audio/webm";
        stopTracks();
        if (shouldKeep) {
          const blob = new Blob(recordingChunks, { type });
          if (blob.size < 1000) {
            setNotice("O áudio ficou vazio ou curto demais. Grave novamente.", "error");
          } else if (blob.size > MAX_AUDIO_BYTES) {
            setNotice("O áudio passou de 10 MB. Grave uma mensagem mais curta.", "error");
          } else {
            clearAttachment();
            pendingAudio = blob;
            pendingAudioUrl = URL.createObjectURL(blob);
            showAttachmentPreview();
            setNotice("Áudio pronto. Ouça e clique em Enviar.", "success");
          }
        }
        recorder = null;
        recordingChunks = [];
        voiceButton.classList.remove("is-recording");
        voiceButton.setAttribute("aria-label", "Gravar mensagem de voz");
        voiceStatus.textContent = "Toque no microfone para gravar uma mensagem de voz.";
      });
      recorder.start(250);
      recordingStartedAt = Date.now();
      recordingTimer = window.setInterval(updateRecordingTimer, 250);
      voiceButton.classList.add("is-recording");
      voiceButton.setAttribute("aria-label", "Parar gravação de voz");
      voiceStatus.textContent = "Gravando 0:00 · toque no microfone para parar (máx. 2:00)";
      setNotice("Gravando sua voz…");
    } catch (error) {
      stopTracks();
      recorder = null;
      setNotice(`Não foi possível usar o microfone: ${error.message || String(error)}`, "error");
    }
  }

  async function deleteMessage(id) {
    if (!active || !id) return;
    const confirmed = window.siteConfirm
      ? await window.siteConfirm("Apagar esta mensagem e a mídia anexada?", { title: "Apagar mensagem", confirmText: "Apagar", danger: true })
      : window.confirm("Apagar esta mensagem e a mídia anexada?");
    if (!confirmed) return;
    const item = list.querySelector(`[data-message-id="${CSS.escape(id)}"]`);
    const button = item?.querySelector(".dj-chat-delete");
    if (button) button.disabled = true;
    try {
      const { data, error } = await client.from("dj_private_messages")
        .delete().eq("id", id).eq("user_id", user.id).select("media_path").single();
      if (error) throw error;
      if (data?.media_path) {
        const { error: storageError } = await client.storage.from(BUCKET).remove([data.media_path]);
        if (storageError) throw storageError;
      }
      removeMessage(id);
      setNotice("Mensagem apagada.", "success");
    } catch (error) {
      if (button) button.disabled = false;
      setNotice(friendlyError(error, "Não foi possível apagar"), "error");
    }
  }

  async function mount(nextClient, nextUser, nextProfile) {
    if (!nextClient || !nextUser || !nextProfile) return;
    if (active && user?.id === nextUser.id) {
      profile = nextProfile;
      return;
    }
    await unmount();
    client = nextClient;
    user = nextUser;
    profile = nextProfile;
    active = true;
    section.hidden = false;
    const ticket = ++generation;
    renderedIds.clear();
    renderEmpty();
    updateControls();
    setNotice("Carregando o chat privado…");
    await loadHistory(ticket);
    if (ticket === generation) subscribe(ticket);
    updateControls();
  }

  async function unmount() {
    generation += 1;
    active = false;
    section.hidden = true;
    if (recorder && recorder.state !== "inactive") stopRecording(false);
    stopTracks();
    window.clearInterval(recordingTimer);
    recordingTimer = 0;
    clearAttachment();
    const oldChannel = channel;
    channel = null;
    if (oldChannel && client) await client.removeChannel(oldChannel).catch(() => {});
    renderedIds.clear();
    list.replaceChildren();
    voiceButton.classList.remove("is-recording");
    voiceStatus.textContent = "Toque no microfone para gravar uma mensagem de voz.";
    setConnection("Chat privado");
  }

  emojis.forEach((emoji) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = emoji;
    button.setAttribute("aria-label", `Inserir ${emoji}`);
    button.addEventListener("click", () => {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      input.value = `${input.value.slice(0, start)}${emoji}${input.value.slice(end)}`;
      input.focus();
      input.setSelectionRange(start + emoji.length, start + emoji.length);
    });
    emojiGrid.append(button);
  });

  form.addEventListener("submit", sendMessage);
  emojiButton.addEventListener("click", () => {
    const opening = emojiPanel.hidden;
    emojiPanel.hidden = !opening;
    emojiButton.setAttribute("aria-expanded", String(opening));
  });
  photoButton.addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", () => selectPhoto(photoInput.files?.[0]));
  voiceButton.addEventListener("click", () => {
    if (recorder && recorder.state === "recording") stopRecording(true);
    else startRecording();
  });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-message]");
    if (button) deleteMessage(button.dataset.deleteMessage);
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("#djEmojiPanel") && !event.target.closest("#djEmojiButton")) {
      emojiPanel.hidden = true;
      emojiButton.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !emojiPanel.hidden) {
      emojiPanel.hidden = true;
      emojiButton.setAttribute("aria-expanded", "false");
      emojiButton.focus();
    }
  });
  window.addEventListener("beforeunload", () => {
    if (recorder && recorder.state !== "inactive") stopRecording(false);
    stopTracks();
  });

  window.DjPrivateChat = { mount, unmount };
})();
