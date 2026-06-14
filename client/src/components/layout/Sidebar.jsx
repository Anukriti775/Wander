import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "./Sidebar.css";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [inviteCount, setInviteCount] = useState(0);

  useEffect(() => {
    // Retrieve user details from localStorage
    const storedUser = localStorage.getItem("wt_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    // Fetch pending invites count
    const fetchInviteCount = async () => {
      const token = localStorage.getItem("wt_token");
      if (!token) return;

      try {
        const response = await fetch("/api/collaborations/invites", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const invites = await response.json();
          setInviteCount(invites.length);
        }
      } catch (err) {
        console.error("Error fetching invites:", err);
      }
    };

    fetchInviteCount();
    // Poll invites count every 30 seconds for live updates
    const interval = setInterval(fetchInviteCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("wt_token");
    localStorage.removeItem("wt_user");
    navigate("/login");
  };

  const navItems = [
    { path: "/", label: "Explore Feed", icon: "✦" },
    { path: "/folders", label: "My Folders", icon: "📁" },
    { 
      path: "/collaborations", 
      label: "Collaborations", 
      icon: "✉️", 
      badge: inviteCount > 0 ? inviteCount : null 
    },
    { 
      path: user ? `/profile/${user.username}` : "/signup", 
      label: "My Profile", 
      icon: "👤" 
    },
  ];

  return (
    <aside className="wt-sidebar">
      <div className="wt-sidebar__brand">
        <span className="brand-logo">✦</span>
        <span className="brand-name">WanderTales</span>
      </div>

      <nav className="wt-sidebar__nav">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive ? "active" : ""}`}
            >
              <span className="nav-item__icon">{item.icon}</span>
              <span className="nav-item__label">{item.label}</span>
              {item.badge && <span className="nav-item__badge">{item.badge}</span>}
            </Link>
          );
        })}
      </nav>

      {user && (
        <div className="wt-sidebar__profile">
          <div className="profile-card">
            <div className="profile-card__avatar" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {user.avatar ? (
                <img src={user.avatar} alt={user.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
              ) : (
                user.fullName ? user.fullName[0].toUpperCase() : "U"
              )}
            </div>
            <div className="profile-card__details">
              <span className="profile-card__name">{user.fullName}</span>
              <span className="profile-card__username">@{user.username}</span>
            </div>
          </div>

          <button onClick={handleLogout} className="logout-btn">
            <span className="logout-btn__icon">🚪</span>
            <span className="logout-btn__label">Log out</span>
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
