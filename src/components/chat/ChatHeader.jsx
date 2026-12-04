import {
  Bot,
  Sparkles,
  Sun,
  Moon,
  Settings
} from "lucide-react";

export default function ChatHeader({
  title,
  theme,
  onToggleTheme,
  onOpenPersonalization
}) {
  const isDark = theme === "dark";

  return (
    <header className="chat-header">
      <div className="chat-header-title">
        <div className="chat-header-icon">
          <Bot size={21} />
        </div>

        <div>
          <h2>{title || "New Conversation"}</h2>
          <p>
            <Sparkles size={13} />
            NovaAI Assistant
          </p>
        </div>
      </div>

      <div className="chat-header-actions">
        <button
          type="button"
          className="theme-toggle"
          onClick={onOpenPersonalization}
          aria-label="Personalization settings"
          title="Personalization settings"
        >
          <Settings size={19} />
        </button>

        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={
            isDark ? "Switch to light theme" : "Switch to dark theme"
          }
          title={
            isDark ? "Switch to light theme" : "Switch to dark theme"
          }
        >
          {isDark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>
    </header>
  );
}