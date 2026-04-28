import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { verifySecurityQuestion, resetPassword } from "../../api/sheets";
import "./ForgotPassword.css";

const STEPS = { USERNAME: 1, SECURITY: 2, RESET: 3, SUCCESS: 4 };

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(STEPS.USERNAME);
  const [username, setUsername] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");

  // Step 1 → Step 2: verify username exists and get their security question
  const handleUsernameSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) { setError("Please enter your username."); return; }
    setLoading(true); setError("");
    try {
      const res = await verifySecurityQuestion(username.trim(), "__GET_QUESTION__");
      if (res.success || res.question) {
        setSecurityQuestion(res.question || "What is your employee ID?");
        setStep(STEPS.SECURITY);
      } else {
        setError(res.message || "Username not found. Please check and try again.");
      }
    } catch {
      setError("Cannot reach server. Check your internet and try again.");
    }
    setLoading(false);
  };

  // Step 2 → Step 3: verify security answer
  const handleSecuritySubmit = async (e) => {
    e.preventDefault();
    if (!securityAnswer.trim()) { setError("Please enter the answer."); return; }
    setLoading(true); setError("");
    try {
      const res = await verifySecurityQuestion(username.trim(), securityAnswer.trim());
      if (res.success) {
        setStep(STEPS.RESET);
      } else {
        setError(res.message || "Incorrect answer. Please try again.");
      }
    } catch {
      setError("Cannot reach server. Check your internet and try again.");
    }
    setLoading(false);
  };

  // Step 3 → Success: reset password
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!newPassword.trim()) { setError("Please enter a new password."); return; }
    if (newPassword.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true); setError("");
    try {
      const res = await resetPassword(username.trim(), securityAnswer.trim(), newPassword.trim());
      if (res.success) {
        setStep(STEPS.SUCCESS);
      } else {
        setError(res.message || "Failed to reset password. Please try again.");
      }
    } catch {
      setError("Cannot reach server. Check your internet and try again.");
    }
    setLoading(false);
  };

  const stepLabels = ["Enter Username", "Security Check", "New Password"];
  const currentStepIndex = step - 1;

  return (
    <div className="fp-page page">
      <div className="login-bg-orb orb1" />
      <div className="login-bg-orb orb2" />

      <div className="fp-center fade-up">
        {/* Brand */}
        <div className="login-brand">
          <div className="login-logo">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="8" fill="url(#lg-fp)"/>
              <path d="M7 14h14M7 9.5h9M7 18.5h9" stroke="#07070F" strokeWidth="2.2" strokeLinecap="round"/>
              <defs>
                <linearGradient id="lg-fp" x1="0" y1="0" x2="28" y2="28">
                  <stop stopColor="#F5C842"/><stop offset="1" stopColor="#38BDF8"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <h1 className="login-title">Brightbens Digital</h1>
            <p className="login-sub">Password Recovery</p>
          </div>
        </div>

        {/* Step Indicator */}
        {step !== STEPS.SUCCESS && (
          <div className="fp-steps">
            {stepLabels.map((label, i) => (
              <div key={i} className={`fp-step ${i < currentStepIndex ? "done" : i === currentStepIndex ? "active" : ""}`}>
                <div className="fp-step-dot">
                  {i < currentStepIndex ? <span>✓</span> : <span>{i + 1}</span>}
                </div>
                <span className="fp-step-label">{label}</span>
                {i < stepLabels.length - 1 && <div className={`fp-step-line ${i < currentStepIndex ? "done" : ""}`} />}
              </div>
            ))}
          </div>
        )}

        {/* Card */}
        <div className="fp-card card card-grad">

          {/* ── STEP 1: Username ── */}
          {step === STEPS.USERNAME && (
            <form onSubmit={handleUsernameSubmit} noValidate>
              <div className="fp-icon-wrap">🔐</div>
              <h2 className="form-heading">Forgot Password?</h2>
              <p className="form-desc">Enter your username and we'll verify your identity.</p>
              <div className="input-wrap" style={{ marginTop: "20px" }}>
                <label htmlFor="fp-username">Username</label>
                <input
                  id="fp-username"
                  className="input"
                  type="text"
                  placeholder="e.g. emp001 or admin"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoComplete="username"
                />
              </div>
              {error && <div className="login-error" role="alert">{error}</div>}
              <button id="fp-btn-next" type="submit" className="btn btn-primary login-btn" disabled={loading} style={{ marginTop: "20px" }}>
                {loading ? <span className="spinner" /> : null}
                {loading ? "Verifying…" : "Continue →"}
              </button>
            </form>
          )}

          {/* ── STEP 2: Security Question ── */}
          {step === STEPS.SECURITY && (
            <form onSubmit={handleSecuritySubmit} noValidate>
              <div className="fp-icon-wrap">🛡️</div>
              <h2 className="form-heading">Security Check</h2>
              <p className="form-desc">Answer your security question to proceed.</p>
              <div className="fp-question-box">
                <span className="fp-q-label">Security Question</span>
                <p className="fp-q-text">{securityQuestion}</p>
              </div>
              <div className="input-wrap" style={{ marginTop: "16px" }}>
                <label htmlFor="fp-security-answer">Your Answer</label>
                <input
                  id="fp-security-answer"
                  className="input"
                  type="text"
                  placeholder="Enter your answer"
                  value={securityAnswer}
                  onChange={e => setSecurityAnswer(e.target.value)}
                />
              </div>
              {error && <div className="login-error" role="alert">{error}</div>}
              <div className="fp-btn-row">
                <button type="button" className="btn fp-back-btn" onClick={() => { setStep(STEPS.USERNAME); setError(""); }}>
                  ← Back
                </button>
                <button id="fp-btn-verify" type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? <span className="spinner" /> : null}
                  {loading ? "Verifying…" : "Verify →"}
                </button>
              </div>
            </form>
          )}

          {/* ── STEP 3: New Password ── */}
          {step === STEPS.RESET && (
            <form onSubmit={handleResetSubmit} noValidate>
              <div className="fp-icon-wrap">🔑</div>
              <h2 className="form-heading">Set New Password</h2>
              <p className="form-desc">Choose a strong password for your account.</p>
              <div className="form-fields" style={{ marginTop: "20px" }}>
                <div className="input-wrap">
                  <label htmlFor="fp-new-password">New Password</label>
                  <div className="pass-wrap">
                    <input
                      id="fp-new-password"
                      className="input"
                      type={showNew ? "text" : "password"}
                      placeholder="Min. 6 characters"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                    <button type="button" className="pass-toggle" onClick={() => setShowNew(s => !s)} aria-label="Toggle">
                      {showNew ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>
                <div className="input-wrap">
                  <label htmlFor="fp-confirm-password">Confirm Password</label>
                  <div className="pass-wrap">
                    <input
                      id="fp-confirm-password"
                      className="input"
                      type={showConfirm ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                    <button type="button" className="pass-toggle" onClick={() => setShowConfirm(s => !s)} aria-label="Toggle">
                      {showConfirm ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>
              </div>
              {newPassword && (
                <div className="fp-strength">
                  <div className={`fp-strength-bar ${newPassword.length >= 10 ? "strong" : newPassword.length >= 6 ? "medium" : "weak"}`} />
                  <span>{newPassword.length >= 10 ? "Strong" : newPassword.length >= 6 ? "Medium" : "Weak"}</span>
                </div>
              )}
              {error && <div className="login-error" role="alert">{error}</div>}
              <div className="fp-btn-row">
                <button type="button" className="btn fp-back-btn" onClick={() => { setStep(STEPS.SECURITY); setError(""); }}>
                  ← Back
                </button>
                <button id="fp-btn-reset" type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? <span className="spinner" /> : null}
                  {loading ? "Resetting…" : "Reset Password"}
                </button>
              </div>
            </form>
          )}

          {/* ── STEP 4: Success ── */}
          {step === STEPS.SUCCESS && (
            <div className="fp-success">
              <div className="fp-success-icon">✅</div>
              <h2 className="form-heading">Password Reset!</h2>
              <p className="form-desc" style={{ textAlign: "center" }}>
                Your password has been successfully updated. You can now login with your new password.
              </p>
              <button
                id="fp-btn-login"
                className="btn btn-primary login-btn"
                onClick={() => navigate("/login")}
                style={{ marginTop: "24px" }}
              >
                Go to Login →
              </button>
            </div>
          )}
        </div>

        <p className="login-footer">
          Remember your password?{" "}
          <button className="fp-login-link" onClick={() => navigate("/login")}>Sign In</button>
        </p>
      </div>
    </div>
  );
}
