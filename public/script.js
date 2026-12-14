(() => {
  "use strict";

  const chat = document.getElementById("chat");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("input");
  const sendButton = document.getElementById("send");
  const newChatButton = document.getElementById("new-chat");

 const WELCOME_MESSAGE =
    "Hello! I am Knowledge AI, your personal learning assistant. What would you like to learn today?";

  let sessionId = createSessionId();
  let isSending = false;

  function createSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "session-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  }

  function formatTime(date = new Date()) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function scrollToBottom() {
    chat.scrollTop = chat.scrollHeight;
    window.requestAnimationFrame(() => {
      chat.scrollTop = chat.scrollHeight;
    });
  }

  function resizeInput() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 140) + "px";
  }

  function updateControls() {
    const hasText = input.value.trim().length > 0;
    sendButton.disabled = isSending || !hasText;
    newChatButton.disabled = isSending;
  }

  function createMessageRow({ text = "", sender, isWelcome = false, isError = false, isLoading = false }) {
    const row = document.createElement("div");
    row.className = "message-row " + sender;
    if (isWelcome) row.classList.add("welcome");
    if (isError) row.classList.add("error");

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = sender === "user" ? "You" : "AI";

    const content = document.createElement("div");
    content.className = "message-content";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (isLoading) {
      const indicator = document.createElement("div");
      indicator.className = "typing-indicator";
      indicator.setAttribute("role", "status");
      indicator.setAttribute("aria-label", "Assistant is thinking");

      for (let i = 0; i < 3; i += 1) {
        const dot = document.createElement("span");
        dot.className = "typing-dot";
        indicator.appendChild(dot);
      }

      const srText = document.createElement("span");
      srText.className = "sr-only";
      srText.textContent = "Thinking...";
      indicator.appendChild(srText);

      bubble.appendChild(indicator);
    } else {
      bubble.textContent = text;
    }

    content.appendChild(bubble);

    if (!isLoading) {
      const meta = document.createElement("span");
      meta.className = "message-meta";
      meta.textContent = (sender === "user" ? "You" : "Assistant") + " · " + formatTime();
      content.appendChild(meta);
    }

    row.appendChild(avatar);
    row.appendChild(content);

    return { row, bubble, content };
  }

  function appendMessage(options) {
    const elements = createMessageRow(options);
    chat.appendChild(elements.row);
    scrollToBottom();
    return elements;
  }

  function renderWelcomeMessage() {
    appendMessage({
      text: WELCOME_MESSAGE,
      sender: "bot",
      isWelcome: true
    });
  }

  async function sendMessage() {
    if (isSending) return;

    const message = input.value.trim();
    if (!message) return;

    appendMessage({ text: message, sender: "user" });
    input.value = "";
    resizeInput();

    isSending = true;
    updateControls();

    const loadingMessage = appendMessage({ sender: "bot", isLoading: true });

    try {
      const response = await fetch("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message, session_id: sessionId })
      });

      if (!response.ok) {
        throw new Error("Server error " + response.status);
      }

      const data = await response.json();
      const answerText = data && typeof data.answer === "string" && data.answer.trim()
        ? data.answer
        : "No response received.";

      const botReply = createMessageRow({ text: answerText, sender: "bot" });
      loadingMessage.row.replaceWith(botReply.row);
    } catch (error) {
      const errorReply = createMessageRow({
        text: "Error: " + error.message,
        sender: "bot",
        isError: true
      });
      loadingMessage.row.replaceWith(errorReply.row);
    } finally {
      isSending = false;
      updateControls();
      scrollToBottom();
      input.focus();
    }
  }

  function resetChat() {
    if (isSending) return;
    sessionId = createSessionId();
    chat.replaceChildren();
    renderWelcomeMessage();
    input.value = "";
    resizeInput();
    updateControls();
    input.focus();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  input.addEventListener("input", () => {
    resizeInput();
    updateControls();
  });

  newChatButton.addEventListener("click", resetChat);

  renderWelcomeMessage();
  updateControls();
  input.focus();
})();
