import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import "./Header.css";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, setUser] = useState(null);
  const [inviteCount, setInviteCount] = useState(0);

  // Read search query from URL search params
  const searchQuery = searchParams.get("q") || "";

  useEffect(() => {
    const storedUser = localStorage.getItem("wt_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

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
    // Poll invites every 30 seconds
    const interval = setInterval(fetchInviteCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    if (location.pathname !== "/") {
      navigate(`/?q=${encodeURIComponent(val)}`);
    } else {
      if (val) {
        setSearchParams({ q: val });
      } else {
        setSearchParams({});
      }
    }
  };

  return (
    <header className="wt-header">
      <div className="wt-header__container">
        {/* Brand Logo & Title with Go Back button */}
        <div className="wt-header__left">
          {location.pathname !== "/" && (
            <button className="back-nav-btn" onClick={() => navigate(-1)} title="Go Back">
              ←
            </button>
          )}
          <Link to="/" className="wt-header__brand">
            <span className="brand-logo">✦</span>
            <span className="brand-name">WanderTales</span>
          </Link>
        </div>

        {/* Global Search Bar */}
        <div className="wt-header__search">
          <span className="search-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </span>
          <input
            type="text"
            placeholder="Search journals by title, content, or location..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="search-input"
          />
        </div>

        {/* Right side actions */}
        <div className="wt-header__actions">
          <Link to="/collaborations" className="wt-header__action-btn" title="Collaborations">
            <span className="action-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            </span>
            {inviteCount > 0 && <span className="action-badge">{inviteCount}</span>}
          </Link>

          {user && (
            <Link to={`/profile/${user.username}`} className="wt-header__profile-trigger" title="My Profile">
              <div className="header-avatar" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {user.avatar ? (
                  <img src={user.avatar} alt={user.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                ) : (
                  user.fullName ? user.fullName[0].toUpperCase() : "U"
                )}
              </div>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
