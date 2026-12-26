import { useState } from "react";

import { Navigate } from "react-router-dom";

import { loginUser } from "../services/authService";

import { getErrorMessage } from "../services/api";

import {
  saveSession,
  useSession,
} from "../utils/authSession";

import "../styles/login-auth.css";

function Login() {
  const session = useSession();

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // Handle login

  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");

    if (loading) {
      return;
    }

    try {
      setLoading(true);

      const response = await loginUser(
        email.trim(),
        password
      );

      saveSession(response);

      setPassword("");
    } catch (err) {
      setError(
        err.message === "Invalid authentication response."
          ? err.message
          : getErrorMessage(err)
      );

      setPassword("");
    } finally {
      setLoading(false);
    }
  };

  // Redirect already logged-in users

  if (session) {
  return (
    <Navigate
      to={
        session.user.role === "Admin"
          ? "/dashboard"
          : "/inventory"
      }
      replace
    />
  );
}

  return (
    <main className="auth-login-page">

      {/* Branding and Image Section */}

      <section className="auth-login-visual">

        <div className="auth-visual-content">

          <div className="auth-brand">

            <img
              src="/images/logo.jpeg"
              alt="Cotton Industry logo"
            />

            <span>
              Cotton Industry
            </span>

          </div>

          <div className="auth-visual-heading">

            <h1>
              Cotton Industry
              <span>Management System</span>
            </h1>

            <p>
              Manage purchasing, inventory,
              production, quality control and
              sales from a single platform.
            </p>

          </div>

          <p className="auth-visual-footer">
            Cotton Industry Management System
          </p>

        </div>

      </section>

      {/* Login Form Section */}

      <section className="auth-login-section">

        <div className="auth-login-card">

          <div className="auth-mobile-brand">

            <img
              src="/images/logo.jpeg"
              alt="Cotton Industry logo"
            />

          </div>

          <div className="auth-login-heading">

            <h2>Welcome back</h2>

            <p>
              Sign in to access your management dashboard.
            </p>

          </div>

          {/* Error Message */}

          {error && (

            <div
              className="auth-login-error"
              role="alert"
            >
              {error}
            </div>

          )}

          <form
            className="auth-login-form"
            onSubmit={handleLogin}
          >

            {/* Email */}

            <div className="auth-form-group">

              <label htmlFor="email">
                Email Address
              </label>

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                autoComplete="username"
                maxLength={254}
                disabled={loading}
                required
              />

            </div>

            {/* Password */}

            <div className="auth-form-group">

              <label htmlFor="password">
                Password
              </label>

              <div className="auth-password-input">

                <input
                  id="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  autoComplete="current-password"
                  maxLength={128}
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-pressed={showPassword}
                  onClick={() =>
                    setShowPassword(
                      (previous) => !previous
                    )
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            {/* Login Button */}

            <button
              type="submit"
              className="auth-login-button"
              disabled={loading}
            >

              {loading
                ? "Signing in..."
                : "Sign In"}

            </button>

          </form>

          <p className="auth-login-note">
            Access is restricted to authorized employees.
            Contact your administrator for login assistance.
          </p>

        </div>

      </section>

    </main>
  );
}

export default Login;