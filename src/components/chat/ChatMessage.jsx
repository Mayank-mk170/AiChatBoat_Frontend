import { useEffect, useRef, useState } from "react";

import {
  Bot,
  User,
  Copy,
  Check,
  RefreshCw,
  Pencil,
  X,
  Send,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Square,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

// ==================================================
// CODE BLOCK COMPONENT
// ==================================================

function CodeBlock({ language, children }) {
  const [copied, setCopied] = useState(false);

  const code = String(children).replace(/\n$/, "");

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);

      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Code copy failed:", error);
    }
  };

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <span className="code-language">
          {language || "code"}
        </span>

        <button
          type="button"
          className="code-copy-button"
          onClick={handleCopyCode}
          title="Copy code"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <SyntaxHighlighter
        language={language || "text"}
        style={oneDark}
        PreTag="div"
        customStyle={{
          margin: 0,
          padding: "16px",
          borderRadius: "0 0 8px 8px",
          fontSize: "13px",
          lineHeight: "1.6",
          overflowX: "auto",
          background: "#181a20",
        }}
        codeTagProps={{
          style: {
            fontFamily: "Consolas, Monaco, monospace",
          },
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// ==================================================
// MAIN CHAT MESSAGE COMPONENT
// ==================================================

export default function ChatMessage({
  message,
  onRegenerate,
  onEdit,
  onFeedback,
  assistantName = "NovaAI",
  regenerating = false,
  editingDisabled = false,
}) {
  const isUser = message.role?.toUpperCase() === "USER";

  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [editedContent, setEditedContent] = useState(
    message.content || ""
  );

  const [feedback, setFeedback] = useState(
    message.feedback || null
  );

  const [feedbackLoading, setFeedbackLoading] = useState(false);

  // Voice output states
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speechError, setSpeechError] = useState("");

  const utteranceRef = useRef(null);

  // ==================================================
  // SYNC FEEDBACK
  // ==================================================

  useEffect(() => {
    setFeedback(message.feedback || null);
  }, [message.feedback]);

  // ==================================================
  // CLEAN UP SPEECH WHEN MESSAGE CHANGES OR UNMOUNTS
  // ==================================================

  useEffect(() => {
    return () => {
      if (utteranceRef.current && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        utteranceRef.current = null;
      }
    };
  }, [message.content]);

  // ==================================================
  // TEXT TO SPEECH
  // ==================================================

  const handleSpeak = () => {
    if (!message.content || !window.speechSynthesis) {
      setSpeechError(
        "Text-to-speech is not supported by this browser."
      );
      return;
    }

    setSpeechError("");

    // Resume if speech is paused.
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsSpeaking(true);
      return;
    }

    // Pause if speech is already playing.
    if (isSpeaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      return;
    }

    // Stop any previous speech.
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
      message.content
    );

    utterance.lang = navigator.language || "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      setSpeechError("");
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      utteranceRef.current = null;
    };

    utterance.onerror = (event) => {
      setIsSpeaking(false);
      setIsPaused(false);
      utteranceRef.current = null;

      if (event.error !== "canceled" && event.error !== "interrupted") {
        setSpeechError("Unable to play voice. Please try again.");
      }
    };

    utteranceRef.current = utterance;

    window.speechSynthesis.speak(utterance);
  };

  // ==================================================
  // STOP SPEECH
  // ==================================================

  const handleStopSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    utteranceRef.current = null;

    setIsSpeaking(false);
    setIsPaused(false);
    setSpeechError("");
  };

  // ==================================================
  // COPY COMPLETE MESSAGE
  // ==================================================

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content || "");

      setCopied(true);

      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Message copy failed:", error);
    }
  };

  // ==================================================
  // EDIT USER MESSAGE
  // ==================================================

  const handleEdit = () => {
    setEditedContent(message.content || "");
    setIsEditing(true);
  };

  // ==================================================
  // CANCEL EDIT
  // ==================================================

  const handleCancelEdit = () => {
    setEditedContent(message.content || "");
    setIsEditing(false);
  };

  // ==================================================
  // SAVE EDIT
  // ==================================================

  const handleSaveEdit = () => {
    const trimmedContent = editedContent.trim();

    if (!trimmedContent) return;

    if (trimmedContent === message.content) {
      setIsEditing(false);
      return;
    }

    onEdit?.(message, trimmedContent);
    setIsEditing(false);
  };

  // ==================================================
  // SAVE LIKE / DISLIKE FEEDBACK
  // ==================================================

  const handleFeedback = async (selectedFeedback) => {
    if (feedbackLoading || !onFeedback) return;

    const previousFeedback = feedback;

    const newFeedback =
      previousFeedback === selectedFeedback
        ? null
        : selectedFeedback;

    setFeedback(newFeedback);
    setFeedbackLoading(true);

    try {
      await onFeedback(message, newFeedback);
    } catch (error) {
      console.error("Feedback submission failed:", error);

      setFeedback(previousFeedback);
    } finally {
      setFeedbackLoading(false);
    }
  };

  // ==================================================
  // UI
  // ==================================================

  return (
    <div
      className={`chat-message ${
        isUser ? "user-message" : "ai-message"
      }`}
    >
      {!isUser && (
        <div className="message-avatar">
          <Bot size={20} />
        </div>
      )}

      <div className="message-content">
        <div className="message-author">
          {isUser ? "You" : assistantName?.trim() || "NovaAI"}
        </div>

        <div className="message-bubble">
          {isUser && isEditing ? (
            <div className="message-edit-container">
              <textarea
                className="message-edit-textarea"
                value={editedContent}
                onChange={(event) =>
                  setEditedContent(event.target.value)
                }
                rows={Math.min(
                  Math.max(editedContent.split("\n").length, 3),
                  10
                )}
                autoFocus
                disabled={editingDisabled}
              />

              <div className="message-edit-actions">
                <button
                  type="button"
                  className="message-action-button"
                  onClick={handleCancelEdit}
                  disabled={editingDisabled}
                >
                  <X size={15} />
                  Cancel
                </button>

                <button
                  type="button"
                  className="message-action-button edit-save-button"
                  onClick={handleSaveEdit}
                  disabled={
                    editingDisabled || !editedContent.trim()
                  }
                >
                  <Send size={14} />
                  Save & Submit
                </button>
              </div>
            </div>
          ) : (
            <div className="message-text">
              {isUser ? (
                <p>{message.content}</p>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    pre({ children }) {
                      const codeElement = Array.isArray(children)
                        ? children[0]
                        : children;

                      const codeProps = codeElement?.props || {};
                      const className = codeProps.className || "";

                      const languageMatch =
                        /language-([\w+-]+)/.exec(className);

                      const codeContent = codeProps.children ?? "";

                      return (
                        <CodeBlock
                          language={languageMatch?.[1]}
                        >
                          {codeContent}
                        </CodeBlock>
                      );
                    },
                  }}
                >
                  {message.content || ""}
                </ReactMarkdown>
              )}
            </div>
          )}
        </div>

        {!isEditing && (
          <div className="message-actions">
            {isUser ? (
              <button
                type="button"
                className="message-action-button"
                onClick={handleEdit}
                disabled={editingDisabled}
                title="Edit message"
              >
                <Pencil size={14} />
                Edit
              </button>
            ) : (
              message.content && (
                <>
                  {/* COPY BUTTON */}
                  <button
                    type="button"
                    className="message-action-button"
                    onClick={handleCopy}
                    title="Copy response"
                  >
                    {copied ? (
                      <Check size={14} />
                    ) : (
                      <Copy size={14} />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </button>

                  {/* SPEAK / PAUSE / RESUME BUTTON */}
                  <button
                    type="button"
                    className={`message-action-button ${
                      isSpeaking ? "voice-active" : ""
                    }`}
                    onClick={handleSpeak}
                    title={
                      isPaused
                        ? "Resume speech"
                        : isSpeaking
                        ? "Pause speech"
                        : "Read response aloud"
                    }
                    aria-label={
                      isPaused
                        ? "Resume speech"
                        : isSpeaking
                        ? "Pause speech"
                        : "Read response aloud"
                    }
                  >
                    {isPaused ? (
                      <Play size={14} />
                    ) : isSpeaking ? (
                      <Pause size={14} />
                    ) : (
                      <Volume2 size={14} />
                    )}

                    {isPaused
                      ? "Resume"
                      : isSpeaking
                      ? "Pause"
                      : "Read aloud"}
                  </button>

                  {/* STOP SPEECH BUTTON */}
                  {isSpeaking || isPaused ? (
                    <button
                      type="button"
                      className="message-action-button"
                      onClick={handleStopSpeech}
                      title="Stop speech"
                      aria-label="Stop speech"
                    >
                      <VolumeX size={14} />
                      Stop
                    </button>
                  ) : null}

                  {/* REGENERATE BUTTON */}
                  <button
                    type="button"
                    className="message-action-button"
                    onClick={() => onRegenerate?.(message)}
                    disabled={regenerating || editingDisabled}
                    title="Regenerate response"
                  >
                    <RefreshCw
                      size={14}
                      className={
                        regenerating ? "regenerate-spinning" : ""
                      }
                    />
                    Regenerate
                  </button>

                  {/* LIKE BUTTON */}
                  <button
                    type="button"
                    className={`message-action-button feedback-button ${
                      feedback === "LIKE" ? "feedback-active" : ""
                    }`}
                    onClick={() => handleFeedback("LIKE")}
                    disabled={feedbackLoading || editingDisabled}
                    title="Like response"
                    aria-label="Like response"
                    aria-pressed={feedback === "LIKE"}
                  >
                    <ThumbsUp size={15} />
                    Like
                  </button>

                  {/* DISLIKE BUTTON */}
                  <button
                    type="button"
                    className={`message-action-button feedback-button ${
                      feedback === "DISLIKE" ? "feedback-active" : ""
                    }`}
                    onClick={() => handleFeedback("DISLIKE")}
                    disabled={feedbackLoading || editingDisabled}
                    title="Dislike response"
                    aria-label="Dislike response"
                    aria-pressed={feedback === "DISLIKE"}
                  >
                    <ThumbsDown size={15} />
                    Dislike
                  </button>
                </>
              )
            )}
          </div>
        )}

        {/* VOICE ERROR */}
        {speechError && !isUser && (
          <div className="speech-error">
            {speechError}
          </div>
        )}
      </div>

      {isUser && (
        <div className="message-avatar user-avatar">
          <User size={19} />
        </div>
      )}
    </div>
  );
}