import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CollabFolder.css";

const CollabFolder = () => {
  const navigate = useNavigate();

  // State
  const [invites, setInvites] = useState([]);
  const [joinedFolders, setJoinedFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    const userData = localStorage.getItem("wt_user");

    if (!token || !userData) {
      navigate("/signup");
      return;
    }

    setCurrentUser(JSON.parse(userData));
    loadData(token);
  }, [navigate]);

  const loadData = async (token) => {
    setLoading(true);
    try {
      const activeToken = token || localStorage.getItem("wt_token");
      
      // Fetch pending invites
      const invitesRes = await fetch("/api/collaborations/invites", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (invitesRes.ok) {
        const invitesData = await invitesRes.json();
        setInvites(invitesData);
      }

      // Fetch joined collaborative folders
      const foldersRes = await fetch("/api/folders", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (foldersRes.ok) {
        const allFolders = await foldersRes.json();
        const storedUser = JSON.parse(localStorage.getItem("wt_user"));
        
        // Filter folders user belongs to as a collaborator (not owner)
        const joined = allFolders.filter(
          (f) => f.owner._id !== storedUser._id
        );
        setJoinedFolders(joined);
      }
    } catch (err) {
      console.error("Error loading collaboration details:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleInviteAction = async (inviteId, status) => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/collaborations/invites/${inviteId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        await loadData(token);
      } else {
        const errData = await res.json();
        alert(errData.message || "Failed to update invitation.");
      }
    } catch (err) {
      console.error("Error updating invite status:", err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="wt-collab-loading">
        <div className="spinner-global"></div>
        <p>Loading collaborations...</p>
      </div>
    );
  }

  return (
    <div className="wt-collab-page">
      <header className="wt-collab-header">
        <h1>Collaborations</h1>
        <p>Manage pending invitations and collaborate on travel journals with other storytellers.</p>
      </header>

      {/* Invitations Section */}
      <section className="wt-collab-section">
        <h3 className="section-title">Pending Invitations ({invites.length})</h3>

        {invites.length === 0 ? (
          <div className="empty-state-card">
            <p>No pending invitations at the moment.</p>
          </div>
        ) : (
          <div className="invites-list">
            {invites.map((invite) => (
              <div key={invite._id} className="invite-card">
                <div className="invite-card__body">
                  <div className="inviter-avatar">
                    {invite.inviter?.fullName ? invite.inviter.fullName[0].toUpperCase() : "U"}
                  </div>
                  <div className="invite-info">
                    <h4 className="folder-name" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                      {invite.folder?.name}
                    </h4>
                    <p className="inviter-details">
                      Invited by <strong>{invite.inviter?.fullName}</strong> (@{invite.inviter?.username})
                    </p>
                    <p className="invite-date">Received on {formatDate(invite.createdAt)}</p>
                  </div>
                </div>

                <div className="invite-card__actions">
                  <button
                    className="invite-action-btn accept-btn"
                    onClick={() => handleInviteAction(invite._id, "accepted")}
                  >
                    Accept
                  </button>
                  <button
                    className="invite-action-btn decline-btn"
                    onClick={() => handleInviteAction(invite._id, "rejected")}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Joined Collaborative Folders */}
      <section className="wt-collab-section" style={{ marginTop: "40px" }}>
        <h3 className="section-title">Joined Travel Groups ({joinedFolders.length})</h3>

        {joinedFolders.length === 0 ? (
          <div className="empty-state-card">
            <p>You haven't joined any collaborative travel groups yet.</p>
          </div>
        ) : (
          <div className="joined-folders-grid">
            {joinedFolders.map((folder) => (
              <div
                key={folder._id}
                className="joined-folder-card"
                onClick={() => navigate(`/folders/${folder._id}`)}
              >
                <div className="joined-folder-card__icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                </div>
                <h4 className="joined-folder-card__name">{folder.name}</h4>
                <p className="joined-folder-card__desc">
                  {folder.description || "No description provided."}
                </p>
                <div className="joined-folder-card__footer">
                  <span className="owner-badge">
                    Owned by <strong>@{folder.owner?.username}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default CollabFolder;
