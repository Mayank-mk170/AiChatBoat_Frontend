import { useState, useRef, useEffect } from "react";
import {
  Send,
  Mic,
  MicOff,
  Square,
} from "lucide-react";

import { sendTypingEvent } from "../../services/webSocketService";

export default function ChatInput({
  onSend,
  onStop,
  loading,
  conversationId,
}) {
  const [message, setMessage] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState("");

  const typingTimeoutRef = useRef(null);
  const recognitionRef = useRef(null);
  const lastFinalIndexRef = useRef(0);

  // Clean up timers and microphone when component unmounts.
  useEffect(() => {
    return () => {
      clearTimeout(typingTimeoutRef.current);

      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      }
    };
  }, []);

  // ==================================================
  // TYPING EVENTS
  // ==================================================

  const notifyTyping = () => {
    if (!conversationId) return;

    sendTypingEvent(conversationId, true);

    clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      sendTypingEvent(conversationId, false);
    }, 1000);
  };

  const handleMessageChange = (e) => {
    const value = e.target.value;

    setMessage(value);

    if (!conversationId) return;

    if (value.trim()) {
      notifyTyping();
    } else {
      clearTimeout(typingTimeoutRef.current);
      sendTypingEvent(conversationId, false);
    }
  };

  const handleBlur = () => {
    clearTimeout(typingTimeoutRef.current);

    if (conversationId) {
      sendTypingEvent(conversationId, false);
    }
  };

  // ==================================================
  // SPEECH TO TEXT
  // ==================================================

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    setIsListening(false);
  };

  const startListening = () => {
    setSpeechError("");

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError(
        "Speech recognition is not supported by this browser. Try Google Chrome."
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = navigator.language || "en-US";
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      lastFinalIndexRef.current = 0;

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError("");
      };

      recognition.onresult = (event) => {
        let transcript = "";

        for (
          let i = lastFinalIndexRef.current;
          i < event.results.length;
          i++
        ) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
            lastFinalIndexRef.current = i + 1;
          }
        }

        if (transcript.trim()) {
          setMessage((previousMessage) => {
            const separator = previousMessage.trim() ? " " : "";

            return (
              previousMessage +
              separator +
              transcript.trim()
            );
          });

          notifyTyping();
        }
      };

      recognition.onerror = (event) => {
        let errorMessage = "";

        switch (event.error) {
          case "not-allowed":
          case "service-not-allowed":
            errorMessage =
              "Microphone permission denied. Please allow microphone access.";
            break;

          case "no-speech":
            errorMessage =
              "No speech detected. Please try speaking again.";
            break;

          case "audio-capture":
            errorMessage =
              "No microphone found. Please connect a microphone.";
            break;

          case "network":
            errorMessage =
              "Network error during speech recognition. Please try again.";
            break;

          case "aborted":
            errorMessage = "";
            break;

          default:
            errorMessage =
              "Speech recognition failed. Please try again.";
        }

        setSpeechError(errorMessage);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();

    } catch (error) {
      console.error("Speech recognition error:", error);

      setIsListening(false);

      setSpeechError(
        "Unable to start microphone. Please try again."
      );
    }
  };

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // ==================================================
  // SEND MESSAGE
  // ==================================================

  const handleSubmit = (e) => {
    e.preventDefault();

    const content = message.trim();

    if (!content || loading) return;

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    setIsListening(false);
    setSpeechError("");

    clearTimeout(typingTimeoutRef.current);

    if (conversationId) {
      sendTypingEvent(conversationId, false);
    }

    onSend(content);
    setMessage("");
  };

  // ==================================================
  // KEYBOARD EVENTS
  // ==================================================

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // ==================================================
  // STOP GENERATING
  // ==================================================

  const handleStop = () => {
    onStop?.();
  };

  // ==================================================
  // UI
  // ==================================================

  return (
    <form className="chat-input-form" onSubmit={handleSubmit}>

      <textarea
        className="chat-textarea"
        placeholder="Message NovaAI..."
        value={message}
        onChange={handleMessageChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        rows={1}
        disabled={loading}
      />

      <div className="chat-input-actions">

        {/* MICROPHONE BUTTON */}

        <button
          type="button"
          className={`input-icon-button ${
            isListening ? "mic-active" : ""
          }`}
          onClick={handleMicClick}
          aria-label={
            isListening
              ? "Stop voice recording"
              : "Start voice recording"
          }
          aria-pressed={isListening}
          title={
            isListening
              ? "Stop recording"
              : "Start voice input"
          }
          disabled={loading}
        >
          {isListening ? (
            <MicOff size={21} strokeWidth={2} />
          ) : (
            <Mic size={21} strokeWidth={2} />
          )}
        </button>

        {/* STOP GENERATING / SEND BUTTON */}

        {loading ? (
          <button
            type="button"
            className="send-button stop-button"
            onClick={handleStop}
            aria-label="Stop generating"
            title="Stop generating"
          >
            <Square size={18} fill="currentColor" />
          </button>
        ) : (
          <button
            type="submit"
            className="send-button"
            disabled={!message.trim()}
            aria-label="Send message"
            title="Send message"
          >
            <Send size={21} />
          </button>
        )}

      </div>

      {/* RECORDING STATUS */}

      {isListening && (
        <div className="speech-status">
          <span className="recording-dot"></span>
          Listening... Speak now
        </div>
      )}

      {/* SPEECH RECOGNITION ERROR */}

      {speechError && (
        <div className="speech-error">
          {speechError}
        </div>
      )}

    </form>
  );
}