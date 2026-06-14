import { useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";

const ForgotPassword = () => {
  const [formData, setFormData] = useState({
    email: "",
    securityPin: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const validate = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.securityPin.trim()) {
      newErrors.securityPin = "Security PIN is required.";
    } else if (!/^\d{4}$/.test(formData.securityPin)) {
      newErrors.securityPin = "Security PIN must be exactly 4 digits.";
    }

    if (!formData.password) {
      newErrors.password = "New password is required.";
    } else if (formData.password.length < 6) {
      newErrors.password = "New password must be at least 6 characters.";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password-with-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim(),
          securityPin: formData.securityPin,
          newPassword: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(data.message || "Failed to reset password. Please check your PIN and email.");
      } else {
        setSuccessMessage("Your password has been successfully reset!");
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
        <div className="auth-form">
          <div className="auth-form__header">
            <h1>Reset your password</h1>
            <p>Enter your account details and new password to reset.</p>
          </div>

          {serverError && (
            <div className="auth-form__server-error" role="alert">
              {serverError}
            </div>
          )}

          {successMessage && (
            <div style={styles.successBox}>
              <p style={{ fontWeight: "600", margin: "0 0 16px 0" }}>{successMessage}</p>
              <Link to="/login" className="btn-primary" style={{ textDecoration: "none", display: "inline-block", textAlign: "center" }}>
                Go to Sign in →
              </Link>
            </div>
          )}

          {!successMessage && (
            <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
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
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="securityPin">4-Digit Security PIN</label>
                <input
                  id="securityPin"
                  type="password"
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
                {errors.securityPin && <span className="field-error">{errors.securityPin}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="password">New Password</label>
                  <input
                    id="password"
                    type="password"
                    name="password"
                    placeholder="Min. 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                    className={errors.password ? "input-error" : ""}
                  />
                  {errors.password && <span className="field-error">{errors.password}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <input
                    id="confirmPassword"
                    type="password"
                    name="confirmPassword"
                    placeholder="Repeat new password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className={errors.confirmPassword ? "input-error" : ""}
                  />
                  {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
                </div>
              </div>

              <button
                type="submit"
                className={`btn-primary ${loading ? "btn-loading" : ""}`}
                disabled={loading}
              >
                {loading ? <span className="spinner" /> : "Reset Password →"}
              </button>
            </form>
          )}

          <p className="auth-form__switch" style={{ marginTop: "10px" }}>
            Back to <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

const styles = {
  successBox: {
    backgroundColor: "#EFF8F2",
    border: "1px solid #C2E8CE",
    borderLeft: "3px solid var(--sage)",
    color: "#275A3F",
    fontSize: "0.9rem",
    padding: "20px",
    borderRadius: "10px",
    textAlign: "center",
  },
};

export default ForgotPassword;
