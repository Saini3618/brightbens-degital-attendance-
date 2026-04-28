import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { loginUser } from "../../api/sheets";
import "./Login.css";


export default function Login() {
  const [role, setRole] = useState("employee");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) { setError("Please fill all fields."); return; }
    setLoading(true); setError("");
    try {
      const res = await loginUser(username.trim(), password.trim());
      if (res.success) {
        if (res.user.role.toLowerCase() !== role) {
          setError(`This account is not registered as ${role}.`);
          setLoading(false); return;
        }
        login(res.user);
        navigate(res.user.role === "admin" ? "/admin" : "/employee");
      } else {
        setError(res.message || "Invalid credentials. Please try again.");
      }
    } catch {
      setError("Cannot reach server. Check your internet and try again.");
    }
    setLoading(false);
  };

  return (
    <div className="login-page page">
      <div className="login-bg-orb orb1" />
      <div className="login-bg-orb orb2" />

      <div className="login-center fade-up">
        {/* Brand */}
        <div className="login-brand">
          <div className="login-logo">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="8" fill="url(#lg1)"/>
              <path d="M7 14h14M7 9.5h9M7 18.5h9" stroke="#07070F" strokeWidth="2.2" strokeLinecap="round"/>
              <defs>
                <linearGradient id="lg1" x1="0" y1="0" x2="28" y2="28">
                  <stop stopColor="#F5C842"/><stop offset="1" stopColor="#38BDF8"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <h1 className="login-title">Brightbens Digital</h1>
            <p className="login-sub">Attendance Management System</p>
          </div>
        </div>

        {/* Role Tabs */}
        <div className="role-tabs">
          <button
            id="tab-employee"
            className={`role-tab ${role === "employee" ? "active" : ""}`}
            onClick={() => { setRole("employee"); setError(""); }}
            type="button"
          >
            <span className="role-tab-icon">👤</span> Employee
          </button>
          <button
            id="tab-admin"
            className={`role-tab ${role === "admin" ? "active" : ""}`}
            onClick={() => { setRole("admin"); setError(""); }}
            type="button"
          >
            <span className="role-tab-icon">🛡️</span> Admin
          </button>
          <div className={`role-slider ${role === "admin" ? "right" : ""}`} />
        </div>

        {/* Form */}
        <form className="login-form card card-grad" onSubmit={handleSubmit} noValidate>
          <h2 className="form-heading">
            {role === "admin" ? "Admin Login" : "Employee Login"}
          </h2>
          <p className="form-desc">
            {role === "admin"
              ? "Access the command center and manage your team."
              : "Sign in to mark your attendance for today."}
          </p>

          <div className="form-fields">
            <div className="input-wrap">
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                className="input"
                type="text"
                placeholder={role === "admin" ? "admin" : "emp001"}
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>

            <div className="input-wrap">
              <label htmlFor="login-password">Password</label>
              <div className="pass-wrap">
                <input
                  id="login-password"
                  className="input"
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="pass-toggle"
                  onClick={() => setShowPass(s => !s)}
                  aria-label="Toggle password visibility"
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>
          </div>

          {error && <div className="login-error" role="alert">{error}</div>}

          <button id="btn-login" type="submit" className="btn btn-primary login-btn" disabled={loading}>
            {loading ? <span className="spinner" /> : null}
            {loading ? "Signing in…" : `Sign in as ${role === "admin" ? "Admin" : "Employee"}`}
          </button>

          <div className="forgot-link-wrap">
            <button
              type="button"
              className="forgot-link"
              onClick={() => navigate("/forgot-password")}
              id="btn-forgot-password"
            >
              🔑 Forgot your password?
            </button>
          </div>
        </form>

        <p className="login-footer">
          Powered by <span className="grad-text">Brightbens Digital</span> • {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
