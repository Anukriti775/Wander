import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./Auth.css";

const ResetPassword = () => {
  const { token } = useParams();

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const validate = () => {
    const newErrors = {};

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
      const response = await fetch(`/api/auth/reset-password/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: formData.password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(data.message || "Failed to reset password. Please request a new link.");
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
            <h1>Create new password</h1>
            <p>Set a strong password to secure your world.</p>
          </div>

          {serverError && (
            <div className="auth-form__server-error" role="alert">
              {serverError}
            </div>
          )}

          {successMessage && (
            <div style={styles.successBox}>
              <p style={{ fontWeight: "600", margin: "0 0 16px 0" }}>{successMessage}</p>
              <Link to="/login" className="btn-primary" style={{ textDecoration: "none" }}>
                Go to Sign in →
              </Link>
            </div>
          )}

          {!successMessage && (
            <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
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
                  placeholder="Repeat new password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={errors.confirmPassword ? "input-error" : ""}
                  autoComplete="new-password"
                />
                {errors.confirmPassword && (
                  <span className="field-error">{errors.confirmPassword}</span>
                )}
              </div>

              <button
                type="submit"
                className={`btn-primary ${loading ? "btn-loading" : ""}`}
                disabled={loading}
              >
                {loading ? <span className="spinner" /> : "Update Password →"}
              </button>
            </form>
          )}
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

export default ResetPassword;
