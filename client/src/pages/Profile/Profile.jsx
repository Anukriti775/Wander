import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import "./Profile.css";

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();

  // State
  const [currentUser, setCurrentUser] = useState(null);
  const [profileUser, setProfileUser] = useState(null);
  const [folders, setFolders] = useState([]);
  const [isSelf, setIsSelf] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Follow/following list modals state
  const [activeListModal, setActiveListModal] = useState(null); // null, "followers", "following"
  const [listModalSearchQuery, setListModalSearchQuery] = useState("");
  const [currentUserFollowingIds, setCurrentUserFollowingIds] = useState([]);

  // Folder visibility filter state
  const [folderFilter, setFolderFilter] = useState("all");

  // Bio editing state
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState("");

  // Folder creation modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDesc, setNewFolderDesc] = useState("");
  const [newFolderVisibility, setNewFolderVisibility] = useState("private");
  const [modalError, setModalError] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  // Settings modal states
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsFullName, setSettingsFullName] = useState("");
  const [settingsBio, setSettingsBio] = useState("");
  const [isDeletingProfile, setIsDeletingProfile] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsSuccess, setSettingsSuccess] = useState("");

  // Background refresh profile details
  const refreshProfileData = async () => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    try {
      const profileRes = await fetch(`/api/users/profile/${username}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setProfileUser(profileData);
        setBioInput(profileData.bio || "");
        setSettingsFullName(profileData.fullName || "");
        setSettingsBio(profileData.bio || "");

        const storedUserData = localStorage.getItem("wt_user");
        const parsedUser = storedUserData ? JSON.parse(storedUserData) : null;
        
        const selfCheck = parsedUser?.username.toLowerCase() === username.toLowerCase();
        setIsSelf(selfCheck);
        
        if (!selfCheck && parsedUser) {
          const isFollowed = profileData.followers.some(
            (follower) => (follower._id || follower) === parsedUser._id
          );
          setIsFollowing(isFollowed);
        }

        // Keep following IDs synced
        let loggedInUserFollowing = [];
        if (!selfCheck && parsedUser) {
          const curUserRes = await fetch(`/api/users/profile/${parsedUser.username}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (curUserRes.ok) {
            const curUserData = await curUserRes.json();
            loggedInUserFollowing = curUserData.following.map(u => u._id || u);
          }
        } else {
          loggedInUserFollowing = profileData.following.map(u => u._id || u);
        }
        setCurrentUserFollowingIds(loggedInUserFollowing);
      }
    } catch (err) {
      console.error("Error refreshing profile:", err);
    }
  };

  // Load profile and folders
  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    const userData = localStorage.getItem("wt_user");

    if (!token || !userData) {
      navigate("/signup");
      return;
    }

    const parsedUser = JSON.parse(userData);
    setCurrentUser(parsedUser);

    const loadProfileData = async () => {
      setLoading(true);
      try {
        // Fetch profile user profile
        const profileRes = await fetch(`/api/users/profile/${username}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!profileRes.ok) {
          throw new Error("Profile not found");
        }

        const profileData = await profileRes.json();
        setProfileUser(profileData);
        setBioInput(profileData.bio || "");
        setSettingsFullName(profileData.fullName || "");
        setSettingsBio(profileData.bio || "");

        const selfCheck = parsedUser.username.toLowerCase() === username.toLowerCase();
        setIsSelf(selfCheck);
        
        // Check if current user is following the profile user
        if (!selfCheck) {
          const isFollowed = profileData.followers.some(
            (follower) => (follower._id || follower) === parsedUser._id
          );
          setIsFollowing(isFollowed);
        }

        // Fetch logged-in user following list to determine follow states inside lists
        let loggedInUserFollowing = [];
        if (!selfCheck) {
          const curUserRes = await fetch(`/api/users/profile/${parsedUser.username}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (curUserRes.ok) {
            const curUserData = await curUserRes.json();
            loggedInUserFollowing = curUserData.following.map(u => u._id || u);
          }
        } else {
          loggedInUserFollowing = profileData.following.map(u => u._id || u);
        }
        setCurrentUserFollowingIds(loggedInUserFollowing);

        // Fetch folders
        const foldersRes = await fetch(`/api/folders?username=${username}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (foldersRes.ok) {
          const allFolders = await foldersRes.json();
          setFolders(allFolders);
        }
      } catch (err) {
        console.error("Error loading profile details:", err);
      } finally {
        setLoading(false);
      }
    };

    loadProfileData();
  }, [username, navigate]);

  // Filter folders based on selected dropdown visibility value
  const filteredFolders = folders.filter((folder) => {
    if (folderFilter === "all") return true;
    return folder.visibility === folderFilter;
  });

  // Handle Edit Bio Save
  const handleSaveBio = async () => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    try {
      const res = await fetch("/api/users/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bio: bioInput }),
      });

      if (res.ok) {
        const updated = await res.json();
        
        // Update local profile user bio state
        setProfileUser((prev) => ({ ...prev, bio: updated.bio }));
        
        // Update localStorage current user state
        const storedUser = JSON.parse(localStorage.getItem("wt_user"));
        storedUser.bio = updated.bio;
        localStorage.setItem("wt_user", JSON.stringify(storedUser));
        
        setIsEditingBio(false);
      }
    } catch (err) {
      console.error("Error updating bio:", err);
    }
  };

  // Handle Edit Profile Save from Settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settingsFullName.trim()) {
      setSettingsError("Full name is required.");
      return;
    }

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    setIsSavingSettings(true);
    setSettingsError("");
    setSettingsSuccess("");

    try {
      const res = await fetch("/api/users/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: settingsFullName.trim(),
          bio: settingsBio.trim(),
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        
        // Update profile user state
        setProfileUser((prev) => ({
          ...prev,
          fullName: updated.fullName,
          bio: updated.bio,
        }));
        
        // Update current user stored in localStorage
        const storedUser = JSON.parse(localStorage.getItem("wt_user"));
        storedUser.fullName = updated.fullName;
        storedUser.bio = updated.bio;
        localStorage.setItem("wt_user", JSON.stringify(storedUser));
        
        setSettingsSuccess("Profile updated successfully!");
        setTimeout(() => setSettingsSuccess(""), 3000);
      } else {
        const data = await res.json();
        setSettingsError(data.message || "Failed to update profile.");
      }
    } catch (err) {
      console.error("Error updating settings:", err);
      setSettingsError("Server error. Please try again.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Handle Delete Profile
  const handleDeleteProfile = async () => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    try {
      const res = await fetch("/api/users/profile", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        localStorage.removeItem("wt_token");
        localStorage.removeItem("wt_user");
        navigate("/signup");
      } else {
        const data = await res.json();
        alert(data.message || "Failed to delete account.");
      }
    } catch (err) {
      console.error("Error deleting profile:", err);
      alert("Server error. Please try again.");
    }
  };

  // Handle Follow Toggle
  const handleFollowToggle = async () => {
    const token = localStorage.getItem("wt_token");
    if (!token || !profileUser) return;

    const endpoint = `/api/users/${profileUser._id}/${isFollowing ? "unfollow" : "follow"}`;
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setIsFollowing(!isFollowing);
        setProfileUser((prev) => ({
          ...prev,
          followersCount: isFollowing ? prev.followersCount - 1 : prev.followersCount + 1,
        }));
        refreshProfileData();
      }
    } catch (err) {
      console.error("Error toggling follow:", err);
    }
  };

  // Handle avatar file selection & upload
  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be less than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result;
      const token = localStorage.getItem("wt_token");
      if (!token) return;

      try {
        const res = await fetch("/api/users/profile", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ avatar: base64String }),
        });

        if (res.ok) {
          const updated = await res.json();
          // Update profile user state
          setProfileUser((prev) => ({ ...prev, avatar: updated.avatar }));
          // Update current user stored in localStorage
          const storedUser = JSON.parse(localStorage.getItem("wt_user"));
          storedUser.avatar = updated.avatar;
          localStorage.setItem("wt_user", JSON.stringify(storedUser));
        } else {
          const data = await res.json();
          alert(data.message || "Failed to upload avatar.");
        }
      } catch (err) {
        console.error("Error uploading avatar:", err);
        alert("Server error uploading image.");
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerAvatarUpload = () => {
    document.getElementById("avatar-file-input")?.click();
  };

  // Handle follow/unfollow toggle from the followers/following list modals
  const handleModalFollowToggle = async (userId, isUserFollowing) => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    const endpoint = `/api/users/${userId}/${isUserFollowing ? "unfollow" : "follow"}`;
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        // Toggle the follow state locally in the following IDs list
        if (isUserFollowing) {
          setCurrentUserFollowingIds(prev => prev.filter(id => id !== userId));
        } else {
          setCurrentUserFollowingIds(prev => [...prev, userId]);
        }
        // Refresh the profile data in background to keep all counts and user arrays fully sync'd
        await refreshProfileData();
      }
    } catch (err) {
      console.error("Error toggling follow from modal:", err);
    }
  };

  // Handle Folder Creation
  const handleCreateFolderSubmit = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) {
      setModalError("Folder name is required.");
      return;
    }

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    setIsCreatingFolder(true);
    setModalError("");

    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newFolderName.trim(),
          description: newFolderDesc.trim(),
          visibility: newFolderVisibility,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setFolders((prev) => [data, ...prev]);
        setNewFolderName("");
        setNewFolderDesc("");
        setNewFolderVisibility("private");
        setIsModalOpen(false);
      } else {
        setModalError(data.message || "Failed to create folder.");
      }
    } catch (err) {
      console.error("Error creating folder:", err);
      setModalError("Server error. Please try again.");
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("wt_token");
    localStorage.removeItem("wt_user");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="wt-profile-loading">
        <div className="spinner-global"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="wt-profile-error">
        <h2>Profile Not Found</h2>
        <p>The user you are looking for does not exist or has been removed.</p>
        <Link to="/" className="back-home-btn">Go to Feed</Link>
      </div>
    );
  }

  const usersList = activeListModal === "followers" ? (profileUser?.followers || []) : (profileUser?.following || []);
  const filteredUsers = usersList.filter(u => 
    (u.fullName || "").toLowerCase().includes(listModalSearchQuery.toLowerCase()) || 
    (u.username || "").toLowerCase().includes(listModalSearchQuery.toLowerCase())
  );

  return (
    <div className="wt-profile-page">
      {/* Profile Header */}
      <header className="wt-profile-header">
        <div className="wt-profile-header__avatar-container">
          <div
            className={`wt-profile-header__avatar ${isSelf ? "editable" : ""}`}
            onClick={isSelf ? triggerAvatarUpload : undefined}
            title={isSelf ? "Change Profile Picture" : undefined}
          >
            {profileUser.avatar ? (
              <img src={profileUser.avatar} alt={profileUser.fullName} className="avatar-img" />
            ) : (
              profileUser.fullName ? profileUser.fullName[0].toUpperCase() : "U"
            )}
            {isSelf && (
              <div className="avatar-edit-overlay">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="camera-icon">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                  <circle cx="12" cy="13" r="4"></circle>
                </svg>
              </div>
            )}
          </div>
          {isSelf && (
            <input
              type="file"
              id="avatar-file-input"
              style={{ display: "none" }}
              accept="image/*"
              onChange={handleAvatarChange}
            />
          )}
        </div>

        <div className="wt-profile-header__info">
          <div className="wt-profile-header__identity">
            <h2 className="profile-username">@{profileUser.username}</h2>
            
            <div className="profile-actions-wrapper">
              <button
                className="profile-icon-btn home-btn"
                onClick={() => navigate("/")}
                title="Go to Feed"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
              </button>

              {isSelf ? (
                <button
                  className="profile-icon-btn settings-gear-btn"
                  onClick={() => {
                    setSettingsFullName(profileUser.fullName || "");
                    setSettingsBio(profileUser.bio || "");
                    setIsDeletingProfile(false);
                    setSettingsError("");
                    setSettingsSuccess("");
                    setIsSettingsOpen(true);
                  }}
                  title="Account Settings"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                  </svg>
                </button>
              ) : (
                <button
                  className={`profile-action-btn follow-profile-btn ${isFollowing ? "following" : ""}`}
                  onClick={handleFollowToggle}
                >
                  {isFollowing ? "Following" : "Follow"}
                </button>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="wt-profile-header__stats">
            <span className="stat-item">
              <strong>{folders.length}</strong> folders
            </span>
            <span
              className="stat-item clickable"
              onClick={() => setActiveListModal("followers")}
            >
              <strong>{profileUser.followersCount}</strong> followers
            </span>
            <span
              className="stat-item clickable"
              onClick={() => setActiveListModal("following")}
            >
              <strong>{profileUser.followingCount}</strong> following
            </span>
            <span className="stat-item">
              <strong>{profileUser.journalCount || 0}</strong> journals
            </span>
          </div>

          <div className="wt-profile-header__bio">
            <h3 className="profile-fullname">{profileUser.fullName}</h3>
            
            {isEditingBio ? (
              <div className="bio-edit-form">
                <textarea
                  className="bio-edit-textarea"
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Write a short bio about your travels..."
                  maxLength="300"
                />
                <div className="bio-edit-actions">
                  <button className="save-bio-btn" onClick={handleSaveBio}>
                    Save Bio
                  </button>
                </div>
              </div>
            ) : (
              <p className="profile-bio-text">
                {profileUser.bio || "No bio added yet. Tell us about your wanderlust!"}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Folders Dashboard Section */}
      <section className="wt-profile-folders">
        <div className="wt-profile-folders__header">
          <div className="folders-header-left">
            <h3 className="section-title">
              {isSelf ? "My Folders" : "Public Folders"}
            </h3>
            
            {/* Filter Dropdown */}
            <select
              className="wt-folder-filter-select"
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
            >
              <option value="all">All visibility states</option>
              <option value="private">Private folders</option>
              <option value="public">Public folders</option>
              <option value="collaborative">Collaborative folders</option>
            </select>
          </div>

          {isSelf && (
            <button
              className="create-folder-trigger-btn"
              onClick={() => setIsModalOpen(true)}
              title="Create New Folder"
            >
              ＋
            </button>
          )}
        </div>

        {filteredFolders.length === 0 ? (
          <div className="empty-folders-state">
            <p>No folders found matching this visibility setting.</p>
            {isSelf && folders.length === 0 && (
              <button className="create-first-folder-btn" onClick={() => setIsModalOpen(true)}>
                Create a Folder
              </button>
            )}
          </div>
        ) : (
          <div className="folders-grid">
            {filteredFolders.map((folder) => {
              const isOwner = currentUser && folder.owner?._id === currentUser._id;
              
              // Determine visibility label
              let visibilityLabel = "Private";
              if (folder.visibility === "public") visibilityLabel = "Public";
              if (folder.visibility === "collaborative") visibilityLabel = "Collaborative";

              return (
                <div key={folder._id} className="folder-card-wrapper" onClick={() => navigate(`/folders/${folder._id}`)}>
                  <div className="folder-card">
                    <span className="folder-card__visibility">{visibilityLabel}</span>
                    
                    <h4 className="folder-card__name">{folder.name}</h4>
                    <p className="folder-card__desc">
                      {folder.description || "No description provided."}
                    </p>
                    
                    <div className="folder-card__footer">
                      <span className="owner-badge">
                        By {isOwner ? "me" : `@${folder.owner?.username}`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Folder Creation Modal Overlay */}
      {isModalOpen && (
        <div className="wt-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="wt-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="wt-modal-header">
              <h3>Create New Folder</h3>
              <button className="close-modal-btn" onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateFolderSubmit} className="wt-modal-form">
              {modalError && <div className="modal-error-message">{modalError}</div>}

              <div className="form-group">
                <label htmlFor="folder-name">Folder Name*</label>
                <input
                  type="text"
                  id="folder-name"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g., Summer Trip 2026"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="folder-desc">Description</label>
                <textarea
                  id="folder-desc"
                  value={newFolderDesc}
                  onChange={(e) => setNewFolderDesc(e.target.value)}
                  placeholder="Describe what journals go in here..."
                  maxLength="200"
                />
              </div>

              <div className="form-group">
                <label htmlFor="folder-visibility">Visibility Setting</label>
                <select
                  id="folder-visibility"
                  value={newFolderVisibility}
                  onChange={(e) => setNewFolderVisibility(e.target.value)}
                >
                  <option value="private">Private (Only me)</option>
                  <option value="public">Public (Visible on Feed)</option>
                  <option value="collaborative">Collaborative (Invite others to write)</option>
                </select>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-form-btn"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isCreatingFolder}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-form-btn"
                  disabled={isCreatingFolder}
                >
                  {isCreatingFolder ? "Creating..." : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Followers / Following List Modal Overlay */}
      {activeListModal && (
        <div className="wt-modal-overlay" onClick={() => { setActiveListModal(null); setListModalSearchQuery(""); }}>
          <div className="wt-modal-content list-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="wt-modal-header">
              <h3>{activeListModal === "followers" ? "Followers" : "Following"}</h3>
              <button className="close-modal-btn" onClick={() => { setActiveListModal(null); setListModalSearchQuery(""); }}>
                ✕
              </button>
            </div>

            <div className="modal-search-box">
              <input
                type="text"
                placeholder="Search users..."
                className="modal-search-input"
                value={listModalSearchQuery}
                onChange={(e) => setListModalSearchQuery(e.target.value)}
              />
            </div>

            <div className="modal-users-list">
              {filteredUsers.length === 0 ? (
                <div className="empty-users-state">
                  <p>No users found.</p>
                </div>
              ) : (
                filteredUsers.map((userItem) => {
                  const isUserSelf = currentUser && userItem._id === currentUser._id;
                  const isUserFollowing = currentUserFollowingIds.includes(userItem._id);
                  
                  return (
                    <div key={userItem._id} className="modal-user-item">
                      <div 
                        className="modal-user-info"
                        onClick={() => {
                          setActiveListModal(null);
                          setListModalSearchQuery("");
                          navigate(`/profile/${userItem.username}`);
                        }}
                      >
                        <div className="modal-user-avatar">
                          {userItem.avatar ? (
                            <img src={userItem.avatar} alt={userItem.fullName} className="avatar-img" />
                          ) : (
                            userItem.fullName ? userItem.fullName[0].toUpperCase() : "U"
                          )}
                        </div>
                        <div className="modal-user-details">
                          <span className="modal-user-name">{userItem.fullName}</span>
                          <span className="modal-user-username">@{userItem.username}</span>
                        </div>
                      </div>

                      {!isUserSelf && (
                        <button
                          className={`modal-follow-btn ${isUserFollowing ? "following" : ""}`}
                          onClick={() => handleModalFollowToggle(userItem._id, isUserFollowing)}
                        >
                          {isUserFollowing ? "Following" : "Follow"}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="wt-modal-overlay" onClick={() => setIsSettingsOpen(false)}>
          <div className="wt-modal-content settings-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="wt-modal-header">
              <h3>Account Settings</h3>
              <button className="close-modal-btn" onClick={() => setIsSettingsOpen(false)}>
                ✕
              </button>
            </div>

            <div className="settings-modal-body">
              {settingsError && <div className="settings-msg error">{settingsError}</div>}
              {settingsSuccess && <div className="settings-msg success">{settingsSuccess}</div>}

              <form onSubmit={handleSaveSettings} className="wt-modal-form">
                <div className="form-group">
                  <label htmlFor="settings-fullname">Full Name*</label>
                  <input
                    type="text"
                    id="settings-fullname"
                    value={settingsFullName}
                    onChange={(e) => setSettingsFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="settings-bio">Bio</label>
                  <textarea
                    id="settings-bio"
                    value={settingsBio}
                    onChange={(e) => setSettingsBio(e.target.value)}
                    maxLength="300"
                    placeholder="Tell us about your wanderlust..."
                  />
                </div>

                <button
                  type="submit"
                  className="submit-form-btn settings-save-btn"
                  disabled={isSavingSettings}
                >
                  {isSavingSettings ? "Saving..." : "Save Changes"}
                </button>
              </form>

              <hr className="settings-divider" />

              <div className="settings-actions">
                <button className="settings-action-btn logout-btn" onClick={() => { setIsSettingsOpen(false); handleLogout(); }}>
                  Logout
                </button>

                {!isDeletingProfile ? (
                  <button
                    className="settings-action-btn delete-trigger-btn"
                    onClick={() => setIsDeletingProfile(true)}
                  >
                    Delete Profile
                  </button>
                ) : (
                  <div className="delete-confirmation-zone">
                    <p className="delete-warning-text">
                      Are you sure you want to permanently delete your profile? This will delete all your journals, folders, comments, and collaborations. This action cannot be undone.
                    </p>
                    <div className="delete-confirm-buttons">
                      <button
                        className="confirm-delete-btn"
                        onClick={handleDeleteProfile}
                      >
                        Yes, Delete My Account
                      </button>
                      <button
                        className="cancel-delete-btn"
                        onClick={() => setIsDeletingProfile(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
