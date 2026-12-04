import api from "./api";

// Use the same backend URL as Axios
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

const conversationService = {
  // Create conversation
  createConversation: async (title = "New Chat") => {
    const response = await api.post("/api/conversations", { title });
    return response.data;
  },

  // Get all conversations
  getConversations: async () => {
    const response = await api.get("/api/conversations");
    return response.data;
  },

  // Get conversation by ID
  getConversation: async (id) => {
    const response = await api.get(`/api/conversations/${id}`);
    return response.data;
  },

  // Rename conversation
  renameConversation: async (id, title) => {
    const response = await api.patch(
      `/api/conversations/${id}/rename`,
      { title }
    );

    return response.data;
  },

  // Get messages
  getMessages: async (id) => {
    const response = await api.get(`/api/conversations/${id}/messages`);
    return response.data;
  },

  // Send message
  sendMessage: async (id, content) => {
    const response = await api.post(
      `/api/conversations/${id}/chat`,
      { content }
    );

    return response.data;
  },

  // Shared SSE streaming implementation
  streamRequest: async (url, body, onToken, signal) => {
    const token = localStorage.getItem("token");

    // Support both relative API paths and absolute URLs
    const requestUrl = url.startsWith("http")
      ? url
      : `${API_BASE_URL}${url}`;

    const response = await fetch(requestUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      let errorMessage = `Streaming request failed (${response.status})`;

      try {
        const errorData = await response.json();

        errorMessage =
          errorData.message ||
          errorData.detail ||
          errorMessage;
      } catch {
        // Keep default error message.
      }

      const error = new Error(errorMessage);
      error.status = response.status;
      throw error;
    }

    if (!response.body) {
      throw new Error("Streaming response body is not available.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");

    let buffer = "";

    const processEvent = (eventBlock) => {
      const dataLines = eventBlock
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => {
          const value = line.slice(5);
          return value.startsWith(" ") ? value.slice(1) : value;
        });

      if (dataLines.length > 0) {
        onToken(dataLines.join("\n"));
      }
    };

    try {
      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        events.forEach(processEvent);
      }

      buffer += decoder.decode();

      if (buffer.trim()) {
        processEvent(buffer);
      }
    } finally {
      reader.releaseLock();
    }
  },

  // Stream normal AI response
  streamChat: async (id, content, onToken, signal) => {
    return conversationService.streamRequest(
      `/api/conversations/${id}/chat/stream`,
      { content },
      onToken,
      signal
    );
  },

  // Regenerate assistant response
  regenerateResponse: async (
    conversationId,
    assistantMessageId,
    onToken,
    signal
  ) => {
    return conversationService.streamRequest(
      `/api/conversations/${conversationId}/messages/${assistantMessageId}/regenerate`,
      {},
      onToken,
      signal
    );
  },

  // Edit user message and regenerate response
  editAndRegenerate: async (
    conversationId,
    assistantMessageId,
    newContent,
    onToken,
    signal
  ) => {
    return conversationService.streamRequest(
      `/api/conversations/${conversationId}/messages/${assistantMessageId}/edit`,
      { content: newContent },
      onToken,
      signal
    );
  },

  // Save LIKE or DISLIKE feedback
  saveFeedback: async (
    conversationId,
    messageId,
    feedback
  ) => {
    const response = await api.put(
      `/api/conversations/${conversationId}/messages/${messageId}/feedback`,
      { feedback }
    );

    return response.data;
  },

  // Archive conversation
  archiveConversation: async (id) => {
    const response = await api.patch(
      `/api/conversations/${id}/archive`
    );

    return response.data;
  },

  // Delete conversation
  deleteConversation: async (conversationId) => {
    const response = await api.delete(
      `/api/conversations/${conversationId}`
    );

    return response.status === 204;
  },
};

export default conversationService;
