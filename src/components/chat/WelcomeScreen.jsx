
import {
  Bot,
  Code2,
  Lightbulb,
  BookOpen
} from "lucide-react";

const suggestions = [
  {
    icon: <Lightbulb />,
    title: "Brainstorm ideas",
    description: "Help me explore creative ideas."
  },
  {
    icon: <Code2 />,
    title: "Write code",
    description: "Help me write and debug code."
  },
  {
    icon: <BookOpen />,
    title: "Learn something",
    description: "Explain a difficult topic simply."
  }
];

export default function WelcomeScreen({ onSuggestion }) {
  return (
    <div className="welcome-screen">
      <div className="welcome-icon">
        <Bot size={40} />
      </div>

      <h1>
        How can I help you <span className="gradient-text">today?</span>
      </h1>

      <p>
        Ask questions, explore ideas, write code or learn something new.
      </p>

      <div className="suggestion-grid">
        {suggestions.map((item) => (
          <button
            key={item.title}
            className="suggestion-card"
            onClick={() => onSuggestion(item.description)}
          >
            <div className="suggestion-icon">{item.icon}</div>
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
