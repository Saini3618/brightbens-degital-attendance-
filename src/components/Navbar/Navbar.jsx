import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./Navbar.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <nav className="navbar" role="navigation" aria-label="Main navigation">
      <div className="navbar-brand">
        <div className="navbar-logo" aria-hidden="true">B</div>
        <div>
          <span className="navbar-name">Brightbens Digital</span>
          <span className="navbar-sub hide-mobile"> • Attendance</span>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-info hide-mobile">
          <span className="navbar-date">{dateStr}</span>
        </div>
        {user && (
          <div className="navbar-user">
            <div className="user-avatar" aria-label={`Logged in as ${user.name}`}>
              {user.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="user-info hide-mobile">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{user.role}</span>
            </div>
          </div>
        )}
        <button id="btn-logout" className="btn btn-ghost btn-logout" onClick={handleLogout} aria-label="Logout">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span className="hide-mobile">Logout</span>
        </button>
      </div>
    </nav>
  );
}
