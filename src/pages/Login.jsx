
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bot,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2
} from "lucide-react";

import authService from "../services/authService";

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    try {
      setLoading(true);

      const response = await authService.login({
        email: form.email.trim().toLowerCase(),
        password: form.password
      });

      // Save JWT token and email
      authService.saveAuth(response);

      // Redirect after successful login
      navigate("/chat", { replace: true });

    } catch (err) {
      console.error("Login error:", err);

      setError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        "Invalid email or password. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <Link to="/" className="auth-brand">
          <Bot size={30} />
          Nova<span className="gradient-text">AI</span>
        </Link>

        <h1>Welcome back</h1>

        <p className="auth-subtitle">
          Sign in to continue your AI conversations.
        </p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <label>Email address</label>

          <div className="input-wrap">
            <Mail size={18} />

            <input
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              required
            />
          </div>

          <label>Password</label>

          <div className="input-wrap">
            <Lock size={18} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="loading-icon" />
                Signing In...
              </>
            ) : (
              "Sign In"
            )}
          </button>

        </form>

        <p className="auth-switch">
          Don't have an account?{" "}
          <Link to="/register">Create account</Link>
        </p>

      </div>
    </div>
  );
}
