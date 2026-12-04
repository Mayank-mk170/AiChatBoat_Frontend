
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, X } from "lucide-react";

import ChatSidebar from "../components/chat/ChatSidebar";
import ChatHeader from "../components/chat/ChatHeader";
import ChatMessage from "../components/chat/ChatMessage";
import ChatInput from "../components/chat/ChatInput";
import WelcomeScreen from "../components/chat/WelcomeScreen";

import conversationService from "../services/conversationService";
import authService from "../services/authService";
import personalizationService from "../services/personalizationService";

import {
  connectWebSocket,
  disconnectWebSocket,
} from "../services/webSocketService";

export default function Chat() {
  const navigate = useNavigate();

  const messagesEndRef = useRef(null);
  const streamAbortRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [regeneratingMessageId, setRegeneratingMessageId] = useState(null);
  const [error, setError] = useState("");

  // ==================================================
  // PERSONALIZATION
  // ==================================================

  const defaultPreferences = {
    assistantName: "NovaAI",
    responseTone: "FRIENDLY",
    responseLength: "BALANCED",
  };

  const [preferences, setPreferences] = useState(defaultPreferences);
  const [personalizationOpen, setPersonalizationOpen] = useState(false);
  const [loadingPreferences, setLoadingPreferences] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [personalizationError, setPersonalizationError] = useState("");
  const [personalizationSuccess, setPersonalizationSuccess] = useState("");

  const loadPreferences = async () => {
    try {
      setLoadingPreferences(true);
      setPersonalizationError("");

      const savedPreferences =
        await personalizationService.getPreferences();

      setPreferences({
        ...defaultPreferences,
        ...savedPreferences,
      });
    } catch (err) {
      console.error("Failed to load personalization settings:", err);

      if (err.response?.status === 401 || err.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setPersonalizationError(
        err.response?.data?.message ||
        "Unable to load personalization settings."
      );
    } finally {
      setLoadingPreferences(false);
    }
  };

  useEffect(() => {
    loadPreferences();
  }, []);

  const handleOpenPersonalization = () => {
    setPersonalizationError("");
    setPersonalizationSuccess("");
    setPersonalizationOpen(true);
  };

  const handleClosePersonalization = () => {
    if (savingPreferences) return;

    setPersonalizationOpen(false);
    setPersonalizationError("");
    setPersonalizationSuccess("");
  };

  const handlePreferenceChange = (event) => {
    const { name, value } = event.target;

    setPreferences((previous) => ({
      ...previous,
      [name]: value,
    }));

    setPersonalizationError("");
    setPersonalizationSuccess("");
  };

  const handleSavePersonalization = async (event) => {
    event.preventDefault();

    try {
      setSavingPreferences(true);
      setPersonalizationError("");
      setPersonalizationSuccess("");

      const savedPreferences =
        await personalizationService.updatePreferences(preferences);

      setPreferences({
        ...defaultPreferences,
        ...savedPreferences,
      });

      setPersonalizationSuccess("Your preferences have been saved.");
    } catch (err) {
      console.error("Failed to save personalization settings:", err);

      if (err.response?.status === 401 || err.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setPersonalizationError(
        err.response?.data?.message ||
        "Unable to save your preferences. Please try again."
      );
    } finally {
      setSavingPreferences(false);
    }
  };

  // ==================================================
  // THEME MANAGEMENT
  // ==================================================

  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("novaai-theme");
    return savedTheme === "light" ? "light" : "dark";
  });

  useEffect(() => {
    localStorage.setItem("novaai-theme", theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((previousTheme) =>
      previousTheme === "dark" ? "light" : "dark"
    );
  };

  // ==================================================
  // SCROLL CHAT TO BOTTOM
  // ==================================================

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ==================================================
  // ESTABLISH WEBSOCKET CONNECTION
  // ==================================================

  useEffect(() => {
    try {
      connectWebSocket({
        onConnected: () => {
          console.log("NovaAI WebSocket connected successfully!");
        },

        onTyping: (event) => {
          console.log("WebSocket typing event received:", event);
        },

        onError: (error) => {
          console.error("NovaAI WebSocket error:", error);
        },
      });
    } catch (error) {
      console.error("Unable to initialize NovaAI WebSocket:", error);
    }

    return () => {
      disconnectWebSocket();
    };
  }, []);

  // ==================================================
  // LOAD CONVERSATION HISTORY
  // ==================================================

  const loadConversations = async () => {
    try {
      setLoadingConversations(true);

      const data = await conversationService.getConversations();

      setConversations(data);
    } catch (err) {
      console.error("Failed to load conversations:", err);

      if (err.response?.status === 401 || err.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setError("Unable to load conversations.");
    } finally {
      setLoadingConversations(false);
    }
  };

  useEffect(() => {
    loadConversations();

    return () => {
      streamAbortRef.current?.abort();
    };
  }, []);

  // ==================================================
  // CREATE A NEW CONVERSATION
  // ==================================================

  const handleNewChat = () => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;

    setActiveConversation(null);
    setMessages([]);
    setError("");
    setSending(false);
    setRegeneratingMessageId(null);
  };

  // ==================================================
  // STOP AI RESPONSE
  // ==================================================

  const handleStopGenerating = () => {
    streamAbortRef.current?.abort();
  };

  // ==================================================
  // SEND A NEW MESSAGE
  // ==================================================

  const handleSendMessage = async (content) => {
    if (sending || !content.trim()) return;

    setError("");
    setSending(true);
    setRegeneratingMessageId(null);

    let conversation = activeConversation;

    const controller = new AbortController();
    streamAbortRef.current = controller;

    const userMessageId = `user-${Date.now()}`;
    const assistantMessageId = `assistant-${Date.now()}`;

    try {
      // Create conversation when sending the first message
      if (!conversation) {
        conversation = await conversationService.createConversation(
          content.trim()
        );

        if (controller.signal.aborted) return;

        setActiveConversation(conversation);

        setConversations((previous) => [
          conversation,
          ...previous,
        ]);
      }

      // Immediately display user and assistant messages
      setMessages((previous) => [
        ...previous,
        {
          id: userMessageId,
          role: "USER",
          content: content.trim(),
        },
        {
          id: assistantMessageId,
          role: "ASSISTANT",
          content: "",
        },
      ]);

      let fullResponse = "";

      await conversationService.streamChat(
        conversation.id,
        content.trim(),
        (token) => {
          fullResponse += token;

          setMessages((previous) =>
            previous.map((message) =>
              message.id === assistantMessageId
                ? {
                  ...message,
                  content: fullResponse,
                }
                : message
            )
          );
        },
        controller.signal
      );

      if (controller.signal.aborted) return;

      if (!fullResponse.trim()) {
        throw new Error("NovaAI returned an empty response.");
      }

      await loadConversations();

      // Reload messages to get permanent MongoDB IDs.
      // Required for feedback, regeneration and editing.
      const savedMessages = await conversationService.getMessages(
        conversation.id
      );

      if (controller.signal.aborted) return;

      setMessages(savedMessages);

    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) {
        return;
      }

      console.error("Streaming message failed:", err);

      if (err.status === 401 || err.response?.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.message ||
        "Unable to receive NovaAI's response. Please try again."
      );

      // Remove empty assistant placeholder
      setMessages((previous) =>
        previous.filter(
          (message) =>
            message.id !== assistantMessageId ||
            message.content
        )
      );

    } finally {
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
        setSending(false);
        setRegeneratingMessageId(null);
      }
    }
  };

  // ==================================================
  // REGENERATE AN EXISTING ASSISTANT RESPONSE
  // ==================================================

  const handleRegenerate = async (assistantMessage) => {
    if (
      sending ||
      !activeConversation?.id ||
      !assistantMessage?.id
    ) {
      return;
    }

    const assistantIndex = messages.findIndex(
      (message) => message.id === assistantMessage.id
    );

    if (assistantIndex <= 0) {
      setError("Unable to find the original user message.");
      return;
    }

    // Find the original user message before this assistant response
    let userMessage = null;

    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i].role?.toUpperCase() === "USER") {
        userMessage = messages[i];
        break;
      }
    }

    if (!userMessage) {
      setError("Original user message was not found.");
      return;
    }

    const originalContent = assistantMessage.content || "";
    const controller = new AbortController();

    streamAbortRef.current = controller;

    setError("");
    setSending(true);
    setRegeneratingMessageId(assistantMessage.id);

    let regeneratedContent = "";

    try {
      await conversationService.regenerateResponse(
        activeConversation.id,
        assistantMessage.id,
        (token) => {
          regeneratedContent += token;

          // Replace the displayed answer as tokens arrive
          setMessages((previous) =>
            previous.map((message) =>
              message.id === assistantMessage.id
                ? {
                  ...message,
                  content: regeneratedContent,
                }
                : message
            )
          );
        },
        controller.signal
      );

      if (controller.signal.aborted) {
        throw new DOMException("Regeneration stopped", "AbortError");
      }

      if (!regeneratedContent.trim()) {
        throw new Error("NovaAI returned an empty regenerated response.");
      }

      // Refresh saved assistant message and its feedback state.
      const savedMessages = await conversationService.getMessages(
        activeConversation.id
      );

      if (controller.signal.aborted) return;

      setMessages(savedMessages);

    } catch (err) {
      // Restore the previous answer if regeneration fails or is stopped
      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantMessage.id
            ? {
              ...message,
              content: originalContent,
            }
            : message
        )
      );

      if (err.name === "AbortError" || controller.signal.aborted) {
        console.log("Response regeneration stopped.");
        return;
      }

      console.error("Response regeneration failed:", err);

      if (err.status === 401 || err.response?.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.message ||
        "Unable to regenerate the response. Please try again."
      );

    } finally {
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
        setSending(false);
        setRegeneratingMessageId(null);
      }
    }
  };

  // ==================================================
  // EDIT USER MESSAGE AND REGENERATE RESPONSE
  // ==================================================

  const handleEditMessage = async (userMessage, newContent) => {
    if (
      sending ||
      !activeConversation?.id ||
      !userMessage?.id ||
      !newContent?.trim()
    ) {
      return;
    }

    const userIndex = messages.findIndex(
      (message) => message.id === userMessage.id
    );

    if (userIndex === -1) {
      setError("Unable to find the selected message.");
      return;
    }

    // The assistant response must immediately follow the user message
    const assistantMessage = messages[userIndex + 1];

    if (
      !assistantMessage ||
      assistantMessage.role?.toUpperCase() !== "ASSISTANT"
    ) {
      setError("Unable to find the assistant response for this message.");
      return;
    }

    // Editing earlier messages is not supported yet
    if (userIndex + 2 !== messages.length) {
      setError("Currently, you can edit only the latest message.");
      return;
    }

    const originalResponse = assistantMessage.content || "";
    const originalUserContent = userMessage.content;
    const controller = new AbortController();

    streamAbortRef.current = controller;

    setError("");
    setSending(true);
    setRegeneratingMessageId(assistantMessage.id);

    let generatedResponse = "";

    // Clear the old response while the new response streams
    setMessages((previous) =>
      previous.map((message) =>
        message.id === assistantMessage.id
          ? { ...message, content: "" }
          : message
      )
    );

    try {
      await conversationService.editAndRegenerate(
        activeConversation.id,
        assistantMessage.id,
        newContent.trim(),
        (token) => {
          generatedResponse += token;

          setMessages((previous) =>
            previous.map((message) =>
              message.id === assistantMessage.id
                ? {
                  ...message,
                  content: generatedResponse,
                }
                : message
            )
          );
        },
        controller.signal
      );

      if (controller.signal.aborted) {
        throw new DOMException("Editing stopped", "AbortError");
      }

      if (!generatedResponse.trim()) {
        throw new Error("NovaAI returned an empty edited response.");
      }

      // Update the user message after successful generation
      setMessages((previous) =>
        previous.map((message) =>
          message.id === userMessage.id
            ? {
              ...message,
              content: newContent.trim(),
            }
            : message
        )
      );

      await loadConversations();

      // Reload permanent message IDs and saved message data.
      const savedMessages = await conversationService.getMessages(
        activeConversation.id
      );

      if (controller.signal.aborted) return;

      setMessages(savedMessages);

    } catch (err) {
      // Restore the previous answer and original user message
      setMessages((previous) =>
        previous.map((message) => {
          if (message.id === userMessage.id) {
            return {
              ...message,
              content: originalUserContent,
            };
          }

          if (message.id === assistantMessage.id) {
            return {
              ...message,
              content: originalResponse,
            };
          }

          return message;
        })
      );

      if (err.name === "AbortError" || controller.signal.aborted) {
        console.log("Message editing stopped.");
        return;
      }

      console.error("Edit and regenerate failed:", err);

      if (err.status === 401 || err.response?.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.message ||
        "Unable to edit the message. Please try again."
      );

    } finally {
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
        setSending(false);
        setRegeneratingMessageId(null);
      }
    }
  };

  // ==================================================
  // SAVE LIKE / DISLIKE FEEDBACK
  // ==================================================

  const handleFeedback = async (message, feedback) => {
    if (!activeConversation?.id || !message?.id) {
      throw new Error("Conversation or message ID is missing.");
    }

    // Backend supports LIKE and DISLIKE only.
    if (!["LIKE", "DISLIKE"].includes(feedback)) {
      throw new Error("Invalid feedback selection.");
    }

    try {
      const savedMessage = await conversationService.saveFeedback(
        activeConversation.id,
        message.id,
        feedback
      );

      // Update message with the saved backend response.
      setMessages((previous) =>
        previous.map((item) =>
          item.id === savedMessage.id
            ? {
              ...item,
              feedback: savedMessage.feedback,
            }
            : item
        )
      );

      return savedMessage;

    } catch (err) {
      console.error("Failed to save feedback:", err);

      if (err.status === 401 || err.response?.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
      } else {
        setError(
          err.message ||
          "Unable to save feedback. Please try again."
        );
      }

      throw err;
    }
  };

  // ==================================================
  // LOAD SELECTED CONVERSATION MESSAGES
  // ==================================================

  const handleSelectConversation = async (conversation) => {
    if (sending) return;

    try {
      setActiveConversation(conversation);
      setMessages([]);
      setError("");
      setLoadingMessages(true);

      const data = await conversationService.getMessages(
        conversation.id
      );

      setMessages(data);

    } catch (err) {
      console.error("Failed to load messages:", err);

      if (err.response?.status === 401 || err.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setError("Unable to load this conversation.");

    } finally {
      setLoadingMessages(false);
    }
  };

  // ==================================================
  // ARCHIVE CONVERSATION
  // ==================================================

  const handleArchiveConversation = async (conversationId) => {
    if (sending) return;

    try {
      await conversationService.archiveConversation(conversationId);

      setConversations((previous) =>
        previous.filter((item) => item.id !== conversationId)
      );

      if (activeConversation?.id === conversationId) {
        handleNewChat();
      }

    } catch (err) {
      console.error("Archive failed:", err);
      setError("Unable to archive conversation.");
    }
  };

  // ==================================================
  // RENAME CONVERSATION
  // ==================================================

  const handleRenameConversation = async (conversationId, newTitle) => {
    try {
      const updatedConversation =
        await conversationService.renameConversation(
          conversationId,
          newTitle
        );

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, title: updatedConversation.title }
            : conversation
        )
      );

      if (activeConversation?.id === conversationId) {
        setActiveConversation((previous) => ({
          ...previous,
          title: updatedConversation.title,
        }));
      }

      return updatedConversation;
    } catch (err) {
      console.error("Rename conversation failed:", err);
      throw new Error(
        err.response?.data?.message ||
        err.message ||
        "Unable to rename conversation."
      );
    }
  };

  // ==================================================
  // DELETE CONVERSATION
  // ==================================================

  const handleDeleteConversation = async (conversationId) => {
    if (sending) return;

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this conversation and all its messages?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await conversationService.deleteConversation(conversationId);

      // Remove the deleted conversation from the sidebar
      setConversations((previous) =>
        previous.filter((item) => item.id !== conversationId)
      );

      // Return to a new chat if the deleted conversation was open
      if (activeConversation?.id === conversationId) {
        handleNewChat();
      }

    } catch (err) {
      console.error("Delete conversation failed:", err);

      if (err.response?.status === 401 || err.status === 401) {
        authService.logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to delete conversation. Please try again."
      );
    }
  };

  // ==================================================
  // LOGOUT
  // ==================================================

  const handleLogout = () => {
    streamAbortRef.current?.abort();

    disconnectWebSocket();

    authService.logout();

    navigate("/login", { replace: true });
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="chat-layout" data-theme={theme}>
      <ChatSidebar
        conversations={conversations}
        activeConversation={activeConversation}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        onLogout={handleLogout}
        loading={loadingConversations}
      />

      <main className="chat-main">
        <ChatHeader
          title={activeConversation?.title || "New Chat"}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenPersonalization={handleOpenPersonalization}
        />

        {personalizationOpen && (
          <div
            className="personalization-overlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                handleClosePersonalization();
              }
            }}
          >
            <section
              className="personalization-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="personalization-title"
            >
              <div className="personalization-header">
                <div>
                  <h2 id="personalization-title">Personalization</h2>
                  <p>Customize how your NovaAI assistant responds.</p>
                </div>

                <button
                  type="button"
                  className="personalization-close"
                  onClick={handleClosePersonalization}
                  disabled={savingPreferences}
                  aria-label="Close personalization settings"
                >
                  <X size={20} />
                </button>
              </div>

              {loadingPreferences ? (
                <div className="personalization-loading">
                  Loading your preferences...
                </div>
              ) : (
                <form
                  className="personalization-form"
                  onSubmit={handleSavePersonalization}
                >
                  <label htmlFor="assistantName">
                    Assistant name
                  </label>
                  <input
                    id="assistantName"
                    name="assistantName"
                    type="text"
                    value={preferences.assistantName}
                    onChange={handlePreferenceChange}
                    maxLength={40}
                    required
                    placeholder="Enter assistant name"
                  />

                  <label htmlFor="responseTone">
                    Response tone
                  </label>
                  <select
                    id="responseTone"
                    name="responseTone"
                    value={preferences.responseTone}
                    onChange={handlePreferenceChange}
                  >
                    <option value="PROFESSIONAL">Professional</option>
                    <option value="FRIENDLY">Friendly</option>
                    <option value="CASUAL">Casual</option>
                    <option value="TECHNICAL">Technical</option>
                  </select>

                  <label htmlFor="responseLength">
                    Response length
                  </label>
                  <select
                    id="responseLength"
                    name="responseLength"
                    value={preferences.responseLength}
                    onChange={handlePreferenceChange}
                  >
                    <option value="SHORT">Short</option>
                    <option value="BALANCED">Balanced</option>
                    <option value="DETAILED">Detailed</option>
                  </select>

                  {personalizationError && (
                    <p className="personalization-error" role="alert">
                      {personalizationError}
                    </p>
                  )}

                  {personalizationSuccess && (
                    <p className="personalization-success" role="status">
                      {personalizationSuccess}
                    </p>
                  )}

                  <div className="personalization-actions">
                    <button
                      type="button"
                      className="personalization-cancel"
                      onClick={handleClosePersonalization}
                      disabled={savingPreferences}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="personalization-save"
                      disabled={savingPreferences}
                    >
                      {savingPreferences ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}

        {error && (
          <div className="chat-error" role="alert">
            <AlertCircle size={17} />
            {error}

            <button onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}

        <div className="chat-messages-area">
          {loadingMessages ? (
            <div className="chat-loading">
              Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <WelcomeScreen onSuggestion={handleSendMessage} />
          ) : (
            <div className="messages-container">
              {messages.map((message) => {
                const isThinking =
                  sending &&
                  message.role?.toUpperCase() === "ASSISTANT" &&
                  !message.content;

                if (isThinking) {
                  return (
                    <div
                      className="nova-thinking"
                      key={message.id}
                      role="status"
                      aria-live="polite"
                    >
                      <div className="nova-thinking-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>

                      <span>NovaAI is thinking...</span>
                    </div>
                  );
                }

                return (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    assistantName={preferences.assistantName}
                    onRegenerate={handleRegenerate}
                    onEdit={handleEditMessage}
                    onFeedback={handleFeedback}
                    regenerating={regeneratingMessageId === message.id}
                    editingDisabled={sending}
                  />
                );
              })}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="chat-input-area">
          <ChatInput
            onSend={handleSendMessage}
            onStop={handleStopGenerating}
            loading={sending}
            conversationId={activeConversation?.id}
          />

          <p>
            NovaAI can make mistakes. Verify important information.
          </p>
        </div>
      </main>
    </div>
  );
}
