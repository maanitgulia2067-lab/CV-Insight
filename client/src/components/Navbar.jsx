function Navbar({ user, activeTab, onTabChange, onLogout }) {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="navbar-brand-icon">RA</div>
        CV Insight
      </div>

      <div className="navbar-links">
        <button
          className={`nav-link ${activeTab === "analyze" ? "active" : ""}`}
          onClick={() => onTabChange("analyze")}
        >
          Home
        </button>
        <button
          className={`nav-link ${activeTab === "history" ? "active" : ""}`}
          onClick={() => onTabChange("history")}
        >
          My History
        </button>
        <button
          className={`nav-link ${activeTab === "about" ? "active" : ""}`}
          onClick={() => onTabChange("about")}
        >
          About
        </button>
      </div>

      <div className="navbar-right">
        <div className="navbar-user-avatar">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <button className="btn-logout" onClick={onLogout}>
          Logout
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
