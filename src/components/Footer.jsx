
import { Link } from "react-router-dom";
import { Bot, Code2, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-main">
        <div>
          <Link to="/" className="brand">
            <Bot size={25} />
            Nova<span className="gradient-text">AI</span>
          </Link>

          <p>
            Your intelligent companion for ideas and productivity.
          </p>
        </div>

        <div className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/login">Sign in</Link>
          <Link to="/register">Sign up</Link>
        </div>

        <div className="footer-socials">
          <a
            href="https://github.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
          >
            <Code2 size={20} />
          </a>

          <a
            href="mailto:hello@example.com"
            aria-label="Email"
          >
            <Mail size={20} />
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} NovaAI. All rights reserved.
      </div>
    </footer>
  );
}
