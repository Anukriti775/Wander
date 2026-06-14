import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import "./Home.css";

const Home = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // State
  const [currentUser, setCurrentUser] = useState(null);
  const [followingIds, setFollowingIds] = useState([]);
  const [journals, setJournals] = useState([]);
  const [topJournals, setTopJournals] = useState([]);
  const [searchedUsers, setSearchedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Tag filter state
  const [selectedTag, setSelectedTag] = useState("");

  // Get search query from URL params
  const searchQuery = searchParams.get("q") || "";

  const presetTags = [
    { label: "Trekking", value: "trekking" },
    { label: "Rajasthan", value: "rajasthan" },
    { label: "Haunted", value: "haunted" },
    { label: "Beaches", value: "beaches" },
    { label: "Food", value: "food" },
    { label: "Nature", value: "nature" }
  ];

  // Load user profile and top journals list on mount
  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    const userData = localStorage.getItem("wt_user");

    if (!token || !userData) {
      navigate("/signup");
      return;
    }

    const parsedUser = JSON.parse(userData);
    setCurrentUser(parsedUser);

    const loadSidebarData = async () => {
      try {
        // Fetch current user's profile to get up-to-date following list
        const profileRes = await fetch(`/api/users/profile/${parsedUser.username}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          setFollowingIds(profileData.following.map(u => u._id || u));
        }

        // Fetch top journals
        const topJournalsRes = await fetch("/api/journals/explore/top", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (topJournalsRes.ok) {
          const topJournalsData = await topJournalsRes.json();
          setTopJournals(topJournalsData);
        }
      } catch (err) {
        console.error("Error loading sidebar data:", err);
      }
    };

    loadSidebarData();
  }, [navigate]);

  // Fetch trending journals
  const fetchTrendingJournals = async (token) => {
    try {
      const res = await fetch("/api/journals/explore/trending", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setJournals(data);
        setSearchedUsers([]);
      }
    } catch (err) {
      console.error("Error fetching trending journals:", err);
    }
  };

  // Perform search / query update when searchQuery (URL) or selectedTag changes
  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    const performQuery = async () => {
      if (!searchQuery.trim() && !selectedTag) {
        setLoading(true);
        await fetchTrendingJournals(token);
        setLoading(false);
      } else {
        setLoading(true);
        try {
          const params = new URLSearchParams();
          if (searchQuery.trim()) params.append("q", searchQuery.trim());
          if (selectedTag) params.append("tag", selectedTag);

          const res = await fetch(`/api/journals/explore/search?${params.toString()}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            setJournals(data.journals || []);
            setSearchedUsers(data.users || []);
          }
        } catch (err) {
          console.error("Error searching journals:", err);
        } finally {
          setLoading(false);
        }
      }
    };

    performQuery();
  }, [searchQuery, selectedTag]);

  // Handle Tag Click
  const handleTagClick = (tagValue) => {
    if (selectedTag === tagValue) {
      setSelectedTag(""); // Toggle off
    } else {
      setSelectedTag(tagValue);
    }
  };

  // Clear all filters (clears tag and updates URL)
  const handleClearFilters = () => {
    setSelectedTag("");
    setSearchedUsers([]);
    setSearchParams({}); // clears search query parameter
  };

  // Like/Explore Action
  const handleExploreToggle = async (journalId, isExplored) => {
    const token = localStorage.getItem("wt_token");
    if (!token || !currentUser) return;

    const endpoint = `/api/journals/${journalId}/${isExplored ? "unexplore" : "explore"}`;
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const result = await res.json();
        setJournals(prev =>
          prev.map(j => {
            if (j._id === journalId) {
              return {
                ...j,
                explores: result.explores,
                exploresCount: result.exploresCount
              };
            }
            return j;
          })
        );
      }
    } catch (err) {
      console.error("Error toggling explore on journal:", err);
    }
  };

  // Follow/Unfollow Action
  const handleFollowToggle = async (storytellerId, isFollowing) => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    const endpoint = `/api/users/${storytellerId}/${isFollowing ? "unfollow" : "follow"}`;
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        if (isFollowing) {
          setFollowingIds(prev => prev.filter(id => id !== storytellerId));
        } else {
          setFollowingIds(prev => [...prev, storytellerId]);
        }
      }
    } catch (err) {
      console.error("Error toggling follow:", err);
    }
  };

  // Helpers
  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(dateStr).toLocaleDateString(undefined, options);
  };

  return (
    <div className="wt-feed-layout">
      {/* Left Main Content Area */}
      <div className="wt-feed-main">
        
        {/* Header Title & Theme Tags */}
        <header className="wt-feed-header">
          <div className="wt-feed-header__welcome">
            <h1>Discover Journeys</h1>
            <p>Explore stories, hidden gems, and itineraries shared by the WanderTales community.</p>
          </div>

          <div className="wt-feed-header__filters">
            <div className="wt-quick-tags">
              {presetTags.map((t) => {
                const isActive = selectedTag === t.value;
                return (
                  <button
                    key={t.value}
                    className={`tag-pill ${isActive ? "active" : ""}`}
                    onClick={() => handleTagClick(t.value)}
                  >
                    {t.label}
                  </button>
                );
              })}
              {(searchQuery || selectedTag) && (
                <button className="tag-pill clear-all-btn" onClick={handleClearFilters}>
                  Clear Filters ✕
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Journals Feed */}
        <section className="wt-feed-section">
          <h2 className="wt-feed-section__title">
            {searchQuery || selectedTag ? "Search Results" : "Trending Tales"}
          </h2>

          {searchQuery && searchedUsers.length > 0 && (
            <div className="wt-searched-users-section">
              <h3 className="wt-searched-users__title">Explorers</h3>
              <div className="wt-searched-users__grid">
                {searchedUsers.map((userItem) => {
                  const isSelf = currentUser && currentUser._id === userItem._id;
                  const isFollowing = followingIds.includes(userItem._id);
                  return (
                    <div 
                      key={userItem._id} 
                      className="wt-user-search-card"
                      onClick={() => navigate(`/profile/${userItem.username}`)}
                    >
                      <div className="wt-user-search-avatar" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {userItem.avatar ? (
                          <img src={userItem.avatar} alt={userItem.fullName} className="avatar-img" />
                        ) : (
                          userItem.fullName ? userItem.fullName[0].toUpperCase() : "U"
                        )}
                      </div>
                      <div className="wt-user-search-details">
                        <span className="wt-user-search-name">{userItem.fullName}</span>
                        <span className="wt-user-search-username">@{userItem.username}</span>
                      </div>
                      {!isSelf && (
                        <button
                          className={`wt-user-search-follow-btn ${isFollowing ? "following" : ""}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFollowToggle(userItem._id, isFollowing);
                          }}
                        >
                          {isFollowing ? "Following" : "Follow"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {loading ? (
            <div className="wt-feed-status">
              <div className="spinner-global"></div>
              <p>Fetching journals...</p>
            </div>
          ) : journals.length === 0 ? (
            <div className="wt-feed-status">
              <p>No journals found matching your search options.</p>
            </div>
          ) : (
            <div className="wt-journals-grid">
              {journals.map((journal) => {
                const isExplored = currentUser && journal.explores?.includes(currentUser._id);
                const hasCover = journal.images && journal.images.length > 0;
                
                return (
                  <article
                    key={journal._id}
                    className="wt-journal-card"
                    onClick={() => navigate(`/journals/${journal._id}`)}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="wt-journal-card__cover">
                      {hasCover ? (
                        <img
                          src={journal.images[0]}
                          alt={journal.title}
                          className="wt-journal-card__img"
                        />
                      ) : (
                        <span style={{ fontSize: "14px", color: "var(--muted)", fontWeight: "600" }}>
                          No Cover Photo
                        </span>
                      )}
                      
                      {journal.location && (
                        <div className="wt-journal-card__badge-location">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "3px" }}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                          {journal.location}
                        </div>
                      )}
                    </div>

                    <div className="wt-journal-card__body">
                      <div
                        className="wt-journal-card__author"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/profile/${journal.author?.username}`);
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        <div className="wt-journal-card__author-avatar" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          {journal.author?.avatar ? (
                            <img src={journal.author.avatar} alt={journal.author.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                          ) : (
                            journal.author?.fullName ? journal.author.fullName[0].toUpperCase() : "U"
                          )}
                        </div>
                        <div className="wt-journal-card__author-info">
                          <span className="wt-journal-card__author-name">
                            {journal.author?.fullName || "Wanderer"}
                          </span>
                          <span className="wt-journal-card__date">
                            {formatDate(journal.createdAt)}
                          </span>
                        </div>
                      </div>

                      <h3 className="wt-journal-card__title">{journal.title}</h3>
                      <p className="wt-journal-card__preview">{journal.content}</p>

                      {journal.tags && journal.tags.length > 0 && (
                        <div className="wt-journal-card__tags">
                          {journal.tags.map((tag, i) => (
                            <span key={i} className="wt-journal-card__tag">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="wt-journal-card__footer">
                        <span className="wt-journal-card__folder">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "4px" }}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                          {journal.folder?.name || "Public Folder"}
                        </span>
                        
                        <button
                          className={`explore-btn ${isExplored ? "active" : ""}`}
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent card click navigation
                            handleExploreToggle(journal._id, isExplored);
                          }}
                        >
                          <span style={{ display: "flex", alignItems: "center" }}>
                            {isExplored ? (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                            ) : (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                            )}
                          </span>
                          <span>{journal.exploresCount ?? journal.explores?.length ?? 0}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right Sidebar - Top Journals Leaderboard */}
      <aside className="wt-leaderboard">
        <h3 className="wt-leaderboard__title">
          Top Journals
        </h3>
        
        {topJournals.length === 0 ? (
          <p style={{ fontSize: "14px", color: "var(--muted)" }}>No trending journals yet.</p>
        ) : (
          <div className="wt-leaderboard__list">
            {topJournals.map((journalItem, index) => {
              const rankClass = index < 3 ? `rank-${index + 1}` : "";
              const author = journalItem.author;
              return (
                <div 
                  key={journalItem._id} 
                  className="wt-leaderboard-item" 
                  style={{ cursor: "pointer" }} 
                  onClick={() => navigate(`/journals/${journalItem._id}`)}
                >
                  <div className={`wt-leaderboard-item__rank ${rankClass}`}>
                    {index + 1}
                  </div>
                  
                  <div 
                    className="wt-leaderboard-item__avatar" 
                    style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/profile/${author.username}`);
                    }}
                    title={`View @${author?.username}'s profile`}
                  >
                    {author?.avatar ? (
                      <img src={author.avatar} alt={author.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                    ) : (
                      author?.fullName ? author.fullName[0].toUpperCase() : "U"
                    )}
                  </div>

                  <div className="wt-leaderboard-item__info">
                    <div className="wt-leaderboard-item__name" title={journalItem.title} style={{ fontWeight: "600", color: "var(--ink)", fontSize: "13px" }}>
                      {journalItem.title}
                    </div>
                    <div className="wt-leaderboard-item__stats">
                      <span>by @{author?.username} • {journalItem.exploresCount} explores</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
};

export default Home;
