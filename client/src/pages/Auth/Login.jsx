import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const validate = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.password) {
      newErrors.password = "Password is required.";
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(data.message || "Login failed. Please try again.");
      } else {
        // Store token and user details in localStorage
        if (data.token) {
          localStorage.setItem("wt_token", data.token);
        }
        if (data.user) {
          localStorage.setItem("wt_user", JSON.stringify(data.user));
        }
        navigate("/");
      }
    } catch (err) {
      setServerError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left panel — decorative (matches signup) */}
      <div className="auth-panel">
        <div className="auth-panel__overlay" />
        <div className="auth-panel__content">
          <div className="auth-panel__logo">
            <span className="logo-compass">✦</span>
            <span className="logo-text">WanderTales</span>
          </div>
          <p className="auth-panel__tagline">
            Every journey deserves<br />a story worth sharing.
          </p>
          <div className="auth-panel__pills">
            <span className="pill">🏔 Trekking</span>
            <span className="pill">🌊 Road Trips</span>
            <span className="pill">🏜 Rajasthan</span>
            <span className="pill">👻 Haunted Places</span>
            <span className="pill">🌏 Solo Travel</span>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="auth-form-panel">
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-form__header">
            <h1>Welcome back</h1>
            <p>Pick up right where you left your story.</p>
          </div>

          {serverError && (
            <div className="auth-form__server-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="arjun@example.com"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? "input-error" : ""}
              autoComplete="email"
            />
            {errors.email && (
              <span className="field-error">{errors.email}</span>
            )}
          </div>

          <div className="form-group">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label htmlFor="password">Password</label>
              <Link to="/forgot-password" style={{ fontSize: "0.78rem", color: "var(--terracotta)", textDecoration: "none", fontWeight: "500" }}>
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              className={errors.password ? "input-error" : ""}
              autoComplete="current-password"
            />
            {errors.password && (
              <span className="field-error">{errors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className={`btn-primary ${loading ? "btn-loading" : ""}`}
            disabled={loading}
          >
            {loading ? (
              <span className="spinner" />
            ) : (
              "Sign in to your account →"
            )}
          </button>

          <p className="auth-form__switch">
            Don't have an account?{" "}
            <Link to="/signup">Sign up</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
