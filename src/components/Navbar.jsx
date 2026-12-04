
import { Link, useNavigate } from "react-router-dom";
import { Bot, Menu, X } from "lucide-react";
import { useState } from "react";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        <span className="brand-icon"><Bot size={25} /></span>
        <span>Nova<span className="gradient-text">AI</span></span>
      </Link>

      <button
        className="mobile-menu"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <div className={`nav-links ${menuOpen ? "open" : ""}`}>
        <a href="/#features" onClick={() => setMenuOpen(false)}>Features</a>
        <a href="/#about" onClick={() => setMenuOpen(false)}>About</a>
        <a href="/#contact" onClick={() => setMenuOpen(false)}>Contact</a>

        <div className="nav-actions">
          <Link to="/login" className="btn-login">Sign in</Link>
          <button
            className="btn-primary"
            onClick={() => navigate("/register")}
          >
            Get Started
          </button>
        </div>
      </div>
    </nav>
  );
}
