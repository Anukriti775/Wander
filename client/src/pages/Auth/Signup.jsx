import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

const Signup = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    securityPin: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const validate = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    }

    if (!formData.username.trim()) {
      newErrors.username = "Username is required.";
    } else if (!/^[a-zA-Z0-9_]{3,20}$/.test(formData.username)) {
      newErrors.username =
        "Username must be 3–20 characters: letters, numbers, underscores only.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.password) {
      newErrors.password = "Password is required.";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    if (!formData.securityPin.trim()) {
      newErrors.securityPin = "Security PIN is required.";
    } else if (!/^\d{4}$/.test(formData.securityPin)) {
      newErrors.securityPin = "Security PIN must be exactly 4 digits.";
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
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName,
          username: formData.username,
          email: formData.email,
          password: formData.password,
          securityPin: formData.securityPin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(data.message || "Signup failed. Please try again.");
      } else {
        // Store token if returned, then redirect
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
      {/* Left panel — decorative */}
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
            <h1>Create your account</h1>
            <p>Start writing your world.</p>
          </div>

          {serverError && (
            <div className="auth-form__server-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              type="text"
              name="fullName"
              placeholder="Arjun Mehta"
              value={formData.fullName}
              onChange={handleChange}
              className={errors.fullName ? "input-error" : ""}
              autoComplete="name"
            />
            {errors.fullName && (
              <span className="field-error">{errors.fullName}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="username">Username</label>
            <div className="input-with-prefix">
              <span className="input-prefix">@</span>
              <input
                id="username"
                type="text"
                name="username"
                placeholder="wanderer_arjun"
                value={formData.username}
                onChange={handleChange}
                className={errors.username ? "input-error" : ""}
                autoComplete="username"
              />
            </div>
            {errors.username && (
              <span className="field-error">{errors.username}</span>
            )}
          </div>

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
            <label htmlFor="securityPin">4-Digit Security PIN (for password reset)</label>
            <input
              id="securityPin"
              type="text"
              name="securityPin"
              placeholder="e.g. 1234"
              maxLength="4"
              value={formData.securityPin}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "");
                handleChange({ target: { name: "securityPin", value: val } });
              }}
              className={errors.securityPin ? "input-error" : ""}
            />
            {errors.securityPin && (
              <span className="field-error">{errors.securityPin}</span>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                name="password"
                placeholder="Min. 6 characters"
                value={formData.password}
                onChange={handleChange}
                className={errors.password ? "input-error" : ""}
                autoComplete="new-password"
              />
              {errors.password && (
                <span className="field-error">{errors.password}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                name="confirmPassword"
                placeholder="Repeat password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={errors.confirmPassword ? "input-error" : ""}
                autoComplete="new-password"
              />
              {errors.confirmPassword && (
                <span className="field-error">{errors.confirmPassword}</span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className={`btn-primary ${loading ? "btn-loading" : ""}`}
            disabled={loading}
          >
            {loading ? (
              <span className="spinner" />
            ) : (
              "Begin your journey →"
            )}
          </button>

          <p className="auth-form__switch">
            Already have an account?{" "}
            <Link to="/login">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Signup;
