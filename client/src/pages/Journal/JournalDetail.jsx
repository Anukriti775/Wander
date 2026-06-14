import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import "./JournalDetail.css";

const JournalDetail = () => {
  const { id: journalId } = useParams();
  const navigate = useNavigate();

  // State
  const [currentUser, setCurrentUser] = useState(null);
  const [journal, setJournal] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [commentError, setCommentError] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [loading, setLoading] = useState(true);

  // Replies state
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Likes state
  const [isExplored, setIsExplored] = useState(false);
  const [exploresCount, setExploresCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    const userData = localStorage.getItem("wt_user");

    if (!token || !userData) {
      navigate("/signup");
      return;
    }

    const parsedUser = JSON.parse(userData);
    setCurrentUser(parsedUser);
    loadJournalDetails(token, parsedUser);
  }, [journalId, navigate]);

  const loadJournalDetails = async (token, userObj) => {
    setLoading(true);
    const activeToken = token || localStorage.getItem("wt_token");
    const activeUser = userObj || currentUser;

    try {
      // Fetch journal details
      const journalRes = await fetch(`/api/journals/${journalId}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });

      if (!journalRes.ok) {
        throw new Error("Journal not found");
      }

      const journalData = await journalRes.json();
      setJournal(journalData);
      setExploresCount(journalData.explores?.length || 0);
      setIsExplored(journalData.explores?.includes(activeUser._id));

      // Fetch comments
      const commentsRes = await fetch(`/api/journals/${journalId}/comments`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (commentsRes.ok) {
        const commentsData = await commentsRes.json();
        setComments(commentsData);
      }
    } catch (err) {
      console.error("Error loading journal detail:", err);
    } finally {
      setLoading(false);
    }
  };

  // Like/Explore Action
  const handleExploreToggle = async () => {
    const token = localStorage.getItem("wt_token");
    if (!token) return;

    const endpoint = `/api/journals/${journalId}/${isExplored ? "unexplore" : "explore"}`;
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const result = await res.json();
        setIsExplored(!isExplored);
        setExploresCount(result.exploresCount);
      }
    } catch (err) {
      console.error("Error toggling explore on journal:", err);
    }
  };

  // Add Comment Submit
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    setIsSubmittingComment(true);
    setCommentError("");

    try {
      const res = await fetch(`/api/journals/${journalId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: newComment.trim() }),
      });

      const data = await res.json();
      if (res.ok) {
        // Clear input
        setNewComment("");
        // Prepend comment
        setComments((prev) => [data, ...prev]);
      } else {
        setCommentError(data.message || "Failed to post comment.");
      }
    } catch (err) {
      console.error("Error posting comment:", err);
      setCommentError("Server error. Please try again.");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  // Delete Comment Action
  const handleDeleteComment = async (commentId) => {
    const confirmDel = window.confirm("Are you sure you want to delete this comment?");
    if (!confirmDel) return;

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/journals/comments/${commentId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        // Filter out deleted comment and its child replies
        setComments((prev) => prev.filter((c) => {
          const parentId = c.parentComment?._id || c.parentComment;
          return c._id !== commentId && parentId !== commentId;
        }));
      } else {
        alert("Failed to delete comment.");
      }
    } catch (err) {
      console.error("Error deleting comment:", err);
    }
  };

  // Reply Submit Action
  const handleReplySubmit = async (e, parentId) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    setIsSubmittingReply(true);
    setCommentError("");

    try {
      const res = await fetch(`/api/journals/${journalId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: replyContent.trim(),
          parentComment: parentId,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setReplyContent("");
        setReplyingToId(null);
        setComments((prev) => [...prev, data]);
      } else {
        setCommentError(data.message || "Failed to post reply.");
      }
    } catch (err) {
      console.error("Error posting reply:", err);
      setCommentError("Server error. Please try again.");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // Render Comment Card Helper
  const renderCommentCard = (comment, isReply = false) => {
    const commentUser = comment.author;
    const isCommentAuthor = currentUser && commentUser && commentUser._id === currentUser._id;
    const isJournalAuthor = currentUser && journal && journal.author && journal.author._id === currentUser._id;

    return (
      <div className={`comment-card ${isReply ? "reply-comment" : "parent-comment"}`}>
        <Link
          to={`/profile/${commentUser?.username}`}
          className="comment-card__avatar"
          style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}
          title={`View @${commentUser?.username}'s profile`}
        >
          {commentUser?.avatar ? (
            <img src={commentUser.avatar} alt={commentUser.fullName} className="avatar-img" />
          ) : (
            commentUser?.fullName ? commentUser.fullName[0].toUpperCase() : "U"
          )}
        </Link>
        <div className="comment-card__body">
          <div className="comment-header">
            <Link to={`/profile/${commentUser?.username}`} className="commenter-name">
              {commentUser?.fullName || "Wanderer"}
            </Link>
            <span className="comment-date">{formatDate(comment.createdAt)}</span>
          </div>
          <p className="comment-content">{comment.content}</p>
          
          {!isReply && (
            <div className="comment-actions-row">
              <button
                className="comment-action-link reply-btn"
                onClick={() => {
                  setReplyingToId(replyingToId === comment._id ? null : comment._id);
                  setReplyContent("");
                }}
              >
                Reply
              </button>
            </div>
          )}
        </div>
        {(isCommentAuthor || isJournalAuthor) && (
          <button
            className="delete-comment-btn"
            onClick={() => handleDeleteComment(comment._id)}
            title="Delete Comment"
          >
            ✕
          </button>
        )}
      </div>
    );
  };

  // Delete Journal Action
  const handleDeleteJournal = async () => {
    const confirmDel = window.confirm("Are you sure you want to permanently delete this journal entry?");
    if (!confirmDel) return;

    const token = localStorage.getItem("wt_token");
    if (!token || !journal) return;

    const targetFolderId = journal.folder._id;

    try {
      const res = await fetch(`/api/journals/${journalId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        navigate(`/folders/${targetFolderId}`);
      } else {
        alert("Failed to delete journal.");
      }
    } catch (err) {
      console.error("Error deleting journal:", err);
    }
  };

  // Helpers
  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="wt-journal-loading">
        <div className="spinner-global"></div>
        <p>Reading tale...</p>
      </div>
    );
  }

  if (!journal) {
    return (
      <div className="wt-journal-error">
        <h2>Tale Not Found</h2>
        <p>The journal you are looking for does not exist or you do not have permission to view it.</p>
        <Link to="/" className="back-feed-btn">Go to Feed</Link>
      </div>
    );
  }

  const isAuthor = currentUser && journal.author._id === currentUser._id;
  const hasCover = journal.images && journal.images.length > 0;

  return (
    <div className="wt-journal-detail-page">
      {/* Journal Cover Cover Image */}
      {hasCover ? (
        <div className="journal-cover-banner">
          <img src={journal.images[0]} alt={journal.title} />
        </div>
      ) : (
        <div className="journal-cover-placeholder">
          <span style={{ fontSize: "14px", color: "rgba(255, 255, 255, 0.7)", fontWeight: "600" }}>
            No Cover Photo
          </span>
        </div>
      )}

      {/* Main Container */}
      <div className="journal-main-container">
        
        {/* Info Header */}
        <header className="journal-detail-header">
          <div className="journal-detail-header__category" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <Link to={`/folders/${journal.folder?._id}`} className="folder-link" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
              {journal.folder?.name}
            </Link>
            {journal.visibility === "private" && (
              <span className="private-indicator-badge" style={{
                backgroundColor: "var(--ink)",
                color: "var(--white)",
                fontSize: "10px",
                fontWeight: "700",
                padding: "3px 10px",
                borderRadius: "var(--radius-full)",
                textTransform: "uppercase",
                letterSpacing: "0.5px"
              }}>
                Private
              </span>
            )}
          </div>

          <h1 className="journal-title">{journal.title}</h1>

          <div className="journal-meta-strip">
            <div className="author-card">
              <div className="author-avatar" style={{ overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {journal.author?.avatar ? (
                  <img src={journal.author.avatar} alt={journal.author.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                ) : (
                  journal.author?.fullName ? journal.author.fullName[0].toUpperCase() : "U"
                )}
              </div>
              <div className="author-info">
                <Link to={`/profile/${journal.author?.username}`} className="author-name-link">
                  {journal.author?.fullName}
                </Link>
                <span className="date-posted">Posted on {formatDate(journal.createdAt)}</span>
              </div>
            </div>

            <div className="meta-stats-actions">
              {journal.location && (
                <span className="location-tag" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                  {journal.location}
                </span>
              )}
              
              <button
                className={`explore-like-btn ${isExplored ? "liked" : ""}`}
                onClick={handleExploreToggle}
              >
                <span style={{ display: "flex", alignItems: "center" }}>
                  {isExplored ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                  )}
                </span>
                <span>{exploresCount} explores</span>
              </button>
            </div>
          </div>

          {journal.tags && journal.tags.length > 0 && (
            <div className="journal-tags-list">
              {journal.tags.map((tag, idx) => (
                <span key={idx} className="tag-badge">#{tag}</span>
              ))}
            </div>
          )}

          {/* Author Controls */}
          {isAuthor && (
            <div className="journal-author-controls">
              <button
                className="control-btn edit-btn"
                onClick={() => navigate(`/journals/${journalId}/edit`)}
              >
                Edit Tale
              </button>
              <button className="control-btn delete-btn" onClick={handleDeleteJournal}>
                Delete Tale
              </button>
            </div>
          )}
        </header>

        {/* Content Body */}
        <article className="journal-content-body">
          <p className="journal-text-paragraph">{journal.content}</p>
        </article>

        {/* Comments Section */}
        <section className="journal-comments-section">
          <h3 className="section-title">Discussion ({comments.length})</h3>

          {/* New comment form */}
          <form onSubmit={handleCommentSubmit} className="new-comment-form">
            {commentError && <div className="comment-error">{commentError}</div>}
            <textarea
              placeholder="Join the discussion... Share your thoughts or questions about this journey."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength="500"
              required
              disabled={isSubmittingComment}
            />
            <div className="form-footer">
              <span className="char-count">{newComment.length}/500</span>
              <button type="submit" disabled={isSubmittingComment || !newComment.trim()}>
                {isSubmittingComment ? "Posting..." : "Post Comment"}
              </button>
            </div>
          </form>

          {/* Comments list */}
          {comments.length === 0 ? (
            <div className="empty-comments">
              <p>No comments posted yet. Be the first to share your thoughts!</p>
            </div>
          ) : (
            <div className="comments-list-stream">
              {(() => {
                const sortedComments = [...comments].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                const parentComments = sortedComments.filter(c => !c.parentComment);
                const repliesByParent = {};
                sortedComments.forEach(c => {
                  if (c.parentComment) {
                    const pId = c.parentComment._id || c.parentComment;
                    if (!repliesByParent[pId]) {
                      repliesByParent[pId] = [];
                    }
                    repliesByParent[pId].push(c);
                  }
                });

                return parentComments.map((parent) => {
                  const commentReplies = repliesByParent[parent._id] || [];
                  return (
                    <div key={parent._id} className="comment-thread-container">
                      {renderCommentCard(parent, false)}

                      {replyingToId === parent._id && (
                        <form
                          onSubmit={(e) => handleReplySubmit(e, parent._id)}
                          className="reply-input-form"
                        >
                          <textarea
                            placeholder="Write a reply..."
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            maxLength="500"
                            required
                            disabled={isSubmittingReply}
                          />
                          <div className="reply-form-actions">
                            <span className="char-count">{replyContent.length}/500</span>
                            <div className="reply-buttons">
                              <button
                                type="button"
                                className="cancel-reply-btn"
                                onClick={() => setReplyingToId(null)}
                                disabled={isSubmittingReply}
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="submit-reply-btn"
                                disabled={isSubmittingReply || !replyContent.trim()}
                              >
                                {isSubmittingReply ? "Replying..." : "Reply"}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}

                      {commentReplies.length > 0 && (
                        <div className="comment-replies-nested-list">
                          {commentReplies.map((reply) => renderCommentCard(reply, true))}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </section>

      </div>
    </div>
  );
};

export default JournalDetail;
