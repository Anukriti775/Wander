import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import "./FolderView.css";

const FolderView = () => {
  const { id: folderId } = useParams();
  const navigate = useNavigate();

  // State
  const [currentUser, setCurrentUser] = useState(null);
  const [folder, setFolder] = useState(null);
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Privileges
  const [isOwner, setIsOwner] = useState(false);
  const [isCollaborator, setIsCollaborator] = useState(false);

  // Collaboration state
  const [collaborators, setCollaborators] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [inviteInput, setInviteInput] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [isInviting, setIsInviting] = useState(false);

  // Folder Settings Edit State
  const [isEditingSettings, setIsEditingSettings] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editVisibility, setEditVisibility] = useState("private");
  const [settingsError, setSettingsError] = useState("");
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    const userData = localStorage.getItem("wt_user");

    if (!token || !userData) {
      navigate("/signup");
      return;
    }

    setCurrentUser(JSON.parse(userData));
    loadFolderAndJournals(token);
  }, [folderId, navigate]);

  const loadFolderAndJournals = async (token) => {
    setLoading(true);
    const activeToken = token || localStorage.getItem("wt_token");
    const storedUser = JSON.parse(localStorage.getItem("wt_user"));

    try {
      // Fetch folder metadata
      const folderRes = await fetch(`/api/folders/${folderId}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });

      if (!folderRes.ok) {
        throw new Error("Folder not found");
      }

      const folderData = await folderRes.json();
      setFolder(folderData);
      
      // Populate settings edit values
      setEditName(folderData.name);
      setEditDesc(folderData.description || "");
      setEditVisibility(folderData.visibility);

      const ownerCheck = folderData.owner._id === storedUser._id;
      const collabCheck = folderData.collaborators.some(
        (c) => (c._id || c) === storedUser._id
      );

      setIsOwner(ownerCheck);
      setIsCollaborator(collabCheck);

      // Fetch journals in folder
      const journalsRes = await fetch(`/api/journals/folder/${folderId}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (journalsRes.ok) {
        const journalsData = await journalsRes.json();
        setJournals(journalsData);
      }

      // Fetch collaborator stats if folder is collaborative and user is owner
      if (folderData.visibility === "collaborative") {
        const collabStatsRes = await fetch(`/api/collaborations/folder/${folderId}`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (collabStatsRes.ok) {
          const stats = await collabStatsRes.json();
          setCollaborators(stats.collaborators || []);
          setPendingInvites(stats.pendingInvites || []);
        }
      }
    } catch (err) {
      console.error("Error loading folder contents:", err);
    } finally {
      setLoading(false);
    }
  };

  // Invite Collaborator Submit
  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    setIsInviting(true);
    setInviteError("");
    setInviteSuccess("");

    try {
      const res = await fetch("/api/collaborations/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          folderId,
          usernameOrEmail: inviteInput.trim(),
          inviteeIdentifier: inviteInput.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setInviteSuccess(`Invitation successfully sent to ${inviteInput}!`);
        setInviteInput("");
        
        // Refresh invites list
        const collabStatsRes = await fetch(`/api/collaborations/folder/${folderId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (collabStatsRes.ok) {
          const stats = await collabStatsRes.json();
          setPendingInvites(stats.pendingInvites || []);
        }
      } else {
        setInviteError(data.message || "Failed to send invitation.");
      }
    } catch (err) {
      console.error("Error sending invitation:", err);
      setInviteError("Server error. Please try again.");
    } finally {
      setIsInviting(false);
    }
  };

  // Leave Folder Action
  const handleLeaveFolder = async () => {
    const confirmLeave = window.confirm("Are you sure you want to leave this collaborative group?");
    if (!confirmLeave) return;

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/folders/${folderId}/leave`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        navigate(`/profile/${currentUser.username}`);
      } else {
        alert("Failed to leave folder.");
      }
    } catch (err) {
      console.error("Error leaving folder:", err);
    }
  };

  // Save Folder Settings Edit
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!editName.trim()) {
      setSettingsError("Folder name is required.");
      return;
    }

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    setIsSavingSettings(true);
    setSettingsError("");

    try {
      const res = await fetch(`/api/folders/${folderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDesc.trim(),
          visibility: editVisibility,
        }),
      });

      if (res.ok) {
        setIsEditingSettings(false);
        await loadFolderAndJournals(token);
      } else {
        const errData = await res.json();
        setSettingsError(errData.message || "Failed to save settings.");
      }
    } catch (err) {
      console.error("Error updating folder settings:", err);
      setSettingsError("Server error. Please try again.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Delete Folder Action
  const handleDeleteFolder = async () => {
    const confirmDel = window.confirm("WARNING: Deleting this folder will permanently delete all journals inside. This cannot be undone. Do you wish to proceed?");
    if (!confirmDel) return;

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/folders/${folderId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        navigate(`/profile/${currentUser.username}`);
      } else {
        alert("Failed to delete folder.");
      }
    } catch (err) {
      console.error("Error deleting folder:", err);
    }
  };

  if (loading) {
    return (
      <div className="wt-folder-loading">
        <div className="spinner-global"></div>
        <p>Loading folder contents...</p>
      </div>
    );
  }

  if (!folder) {
    return (
      <div className="wt-folder-error">
        <h2>Folder Not Found</h2>
        <p>You do not have access to view this folder or it has been removed.</p>
        <Link to="/" className="back-feed-btn">Go to Feed</Link>
      </div>
    );
  }

  const hasWriteAccess = isOwner || isCollaborator;
  let visibilityLabel = "Private";
  if (folder.visibility === "public") visibilityLabel = "Public";
  if (folder.visibility === "collaborative") visibilityLabel = "Collaborative";

  return (
    <div className="wt-folder-page">
      {/* Folder Header */}
      <header className="wt-folder-header">
        <div className="wt-folder-header__details">
          <div className="folder-title-row">
            <h1>{folder.name}</h1>
            <span className="visibility-badge">{visibilityLabel}</span>
          </div>
          <p className="folder-desc">
            {folder.description || "No description provided."}
          </p>
          <div className="folder-meta-row">
            <span className="folder-owner">
              Created by: <Link to={`/profile/${folder.owner?.username}`} style={{ fontWeight: "700", color: "var(--terracotta)", textDecoration: "none" }}>@{folder.owner?.username}</Link>
            </span>
          </div>
        </div>

        <div className="wt-folder-header__actions">
          {hasWriteAccess && (
            <button
              className="folder-action-btn write-btn"
              onClick={() => navigate(`/folders/${folderId}/new-journal`)}
            >
              Write Journal
            </button>
          )}

          {isOwner && (
            <button
              className="folder-action-btn settings-btn"
              onClick={() => setIsEditingSettings(true)}
            >
              Settings
            </button>
          )}

          {isCollaborator && (
            <button className="folder-action-btn leave-btn" onClick={handleLeaveFolder}>
              Leave Group
            </button>
          )}
        </div>
      </header>

      {/* Main Grid: Left is journals, Right (if collaborative) is members list */}
      <div className="wt-folder-content-grid">
        <section className="wt-folder-journals-section">
          <h3 className="section-title">Journals ({journals.length})</h3>

          {journals.length === 0 ? (
            <div className="empty-journals-state">
              <p>No journal entries written in this folder yet.</p>
              {hasWriteAccess && (
                <button
                  className="write-first-journal-btn"
                  onClick={() => navigate(`/folders/${folderId}/new-journal`)}
                >
                  Write Your First Journal
                </button>
              )}
            </div>
          ) : (
            <div className="journals-list-grid">
              {journals.map((journal) => {
                const hasCover = journal.images && journal.images.length > 0;
                return (
                  <article
                    key={journal._id}
                    className="folder-journal-card"
                    onClick={() => navigate(`/journals/${journal._id}`)}
                    style={{ position: "relative" }}
                  >
                    {journal.visibility === "private" && (
                      <span className="private-badge" style={{
                        position: "absolute",
                        top: "12px",
                        left: "12px",
                        backgroundColor: "var(--ink)",
                        color: "var(--white)",
                        fontSize: "9px",
                        fontWeight: "700",
                        padding: "3px 8px",
                        borderRadius: "var(--radius-full)",
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        zIndex: 10
                      }}>
                        Private
                      </span>
                    )}
                    <div className="card-cover">
                      {hasCover ? (
                        <img src={journal.images[0]} alt={journal.title} />
                      ) : (
                        <span className="cover-text" style={{ fontSize: "13px", color: "rgba(255, 255, 255, 0.7)" }}>
                          No Cover Photo
                        </span>
                      )}
                    </div>
                    <div className="card-body">
                      <h4>{journal.title}</h4>
                      <p className="card-preview">{journal.content}</p>
                      <div className="card-meta" onClick={(e) => e.stopPropagation()}>
                        <span className="author">
                          By <Link to={`/profile/${journal.author?.username}`} style={{ fontWeight: "600", color: "var(--terracotta)", textDecoration: "none" }}>@{journal.author?.username}</Link>
                        </span>
                        <span className="likes" style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                          {journal.explores?.length || 0}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Collaborators Column */}
        {folder.visibility === "collaborative" && (
          <aside className="wt-folder-collab-sidebar">
            <h3 className="section-title">Travel Partners</h3>

            <div className="partners-list">
              <div
                className="partner-item owner"
                onClick={() => navigate(`/profile/${folder.owner?.username}`)}
                style={{ cursor: "pointer" }}
                title={`View @${folder.owner?.username}'s profile`}
              >
                <div className="partner-avatar" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {folder.owner?.avatar ? (
                    <img src={folder.owner.avatar} alt={folder.owner.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                  ) : (
                    folder.owner?.fullName ? folder.owner.fullName[0].toUpperCase() : "U"
                  )}
                </div>
                <div className="partner-info">
                  <span className="partner-name">{folder.owner?.fullName}</span>
                  <span className="partner-role">Host</span>
                </div>
              </div>

              {collaborators.map((c) => (
                <div
                  key={c._id}
                  className="partner-item"
                  onClick={() => navigate(`/profile/${c.username}`)}
                  style={{ cursor: "pointer" }}
                  title={`View @${c.username}'s profile`}
                >
                  <div className="partner-avatar" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {c.avatar ? (
                      <img src={c.avatar} alt={c.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                    ) : (
                      c.fullName ? c.fullName[0].toUpperCase() : "U"
                    )}
                  </div>
                  <div className="partner-info">
                    <span className="partner-name">{c.fullName}</span>
                    <span className="partner-role">Writer</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Invite Form (Owner Only) */}
            {isOwner && (
              <div className="invite-partners-panel">
                <h4>Invite Partner</h4>
                <form onSubmit={handleInviteSubmit} className="invite-form">
                  {inviteError && <p className="invite-msg error">{inviteError}</p>}
                  {inviteSuccess && <p className="invite-msg success">{inviteSuccess}</p>}
                  <input
                    type="text"
                    placeholder="Username or email..."
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value)}
                    disabled={isInviting}
                  />
                  <button type="submit" disabled={isInviting}>
                    {isInviting ? "Sending..." : "Send Invite"}
                  </button>
                </form>

                {pendingInvites.length > 0 && (
                  <div className="pending-invites-section">
                    <h5>Pending Invites</h5>
                    <div className="pending-list">
                      {pendingInvites.map((p) => (
                        <div key={p._id} className="pending-item">
                          <span>@{p.receiver?.username}</span>
                          <span className="badge-pending">pending</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Settings Modal (Owner Only) */}
      {isEditingSettings && (
        <div className="wt-modal-overlay" onClick={() => setIsEditingSettings(false)}>
          <div className="wt-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="wt-modal-header">
              <h3>Folder Settings</h3>
              <button className="close-modal-btn" onClick={() => setIsEditingSettings(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="wt-modal-form">
              {settingsError && <div className="modal-error-message">{settingsError}</div>}

              <div className="form-group">
                <label>Folder Name*</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  maxLength="200"
                />
              </div>

              <div className="form-group">
                <label>Visibility Setting</label>
                <select
                  value={editVisibility}
                  onChange={(e) => setEditVisibility(e.target.value)}
                >
                  <option value="private">Private (Only me)</option>
                  <option value="public">Public (Visible on Feed)</option>
                  <option value="collaborative">Collaborative (Invite others to write)</option>
                </select>
              </div>

              <div className="settings-danger-zone">
                <h4>Danger Zone</h4>
                <button
                  type="button"
                  className="delete-folder-btn"
                  onClick={handleDeleteFolder}
                >
                  Delete Folder
                </button>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-form-btn"
                  onClick={() => setIsEditingSettings(false)}
                  disabled={isSavingSettings}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-form-btn"
                  disabled={isSavingSettings}
                >
                  {isSavingSettings ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FolderView;
