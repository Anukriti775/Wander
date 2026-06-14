import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import "./CreateJournal.css";

const CreateJournal = () => {
  const { folderId, id: journalId } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!journalId;

  // Form states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [location, setLocation] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [images, setImages] = useState([]);
  const [visibility, setVisibility] = useState("public");
  
  // App states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [folder, setFolder] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    const userData = localStorage.getItem("wt_user");

    if (!token || !userData) {
      navigate("/signup");
      return;
    }

    const loadWorkspace = async () => {
      setLoading(true);
      setError("");
      try {
        if (isEditMode) {
          // Edit Mode: Fetch journal details
          const res = await fetch(`/api/journals/${journalId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (!res.ok) {
            throw new Error("Journal entry not found.");
          }

          const data = await res.json();
          const parsedUser = JSON.parse(userData);

          // Access control: Verify author
          if (data.author._id !== parsedUser._id) {
            alert("Access denied. You can only edit your own journal entries.");
            navigate(`/folders/${data.folder?._id}`);
            return;
          }

          setTitle(data.title);
          setContent(data.content);
          setLocation(data.location || "");
          setTagsInput(data.tags ? data.tags.join(", ") : "");
          setImages(data.images || []);
          setVisibility(data.visibility || "public");
          setFolder(data.folder);
        } else {
          // Create Mode: Fetch folder details to show context
          const res = await fetch(`/api/folders/${folderId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (!res.ok) {
            throw new Error("Folder not found.");
          }

          const data = await res.json();
          setFolder(data);
        }
      } catch (err) {
        console.error("Error setting up editor workspace:", err);
        setError(err.message || "Failed to load workspace data.");
      } finally {
        setLoading(false);
      }
    };

    loadWorkspace();
  }, [folderId, journalId, isEditMode, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Journal title is required.");
      return;
    }
    if (!content.trim()) {
      setError("Journal content body is required.");
      return;
    }

    const token = localStorage.getItem("wt_token");
    if (!token) return;

    setIsSubmitting(true);

    // Parse comma-separated inputs
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    try {
      const endpoint = isEditMode ? `/api/journals/${journalId}` : "/api/journals";
      const method = isEditMode ? "PUT" : "POST";
      
      const payload = {
        title: title.trim(),
        content: content.trim(),
        location: location.trim(),
        tags,
        images,
        visibility,
      };

      if (!isEditMode) {
        payload.folderId = folderId;
      }

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        // Go back in history to pop this form off the stack
        navigate(-1);
      } else {
        setError(data.message || "Failed to save journal entry.");
      }
    } catch (err) {
      console.error("Error saving journal entry:", err);
      setError("Server error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be less than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImages((prev) => [...prev, reader.result]);
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="wt-editor-loading">
        <div className="spinner-global"></div>
        <p>Loading editor workspace...</p>
      </div>
    );
  }

  if (error && !folder) {
    return (
      <div className="wt-editor-error">
        <h2>Workspace Error</h2>
        <p>{error}</p>
        <Link to="/" className="back-feed-btn">Go to Feed</Link>
      </div>
    );
  }

  return (
    <div className="wt-editor-page">
      <header className="wt-editor-header">
        <h1>{isEditMode ? "Edit Travel Tale" : "Write Travel Tale"}</h1>
        {folder && (
          <p className="editor-subtitle">
            Publishing into folder: <strong>{folder.name}</strong>
          </p>
        )}
      </header>

      <form onSubmit={handleSubmit} className="wt-editor-form">
        {error && <div className="editor-error-banner">{error}</div>}

        <div className="form-group">
          <label htmlFor="journal-title">Tale Title*</label>
          <input
            type="text"
            id="journal-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give your travel story a catchy title..."
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="form-row">
          <div className="form-group flex-1">
            <label htmlFor="journal-location">Location (Optional)</label>
            <input
              type="text"
              id="journal-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Manali, Himachal Pradesh"
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group flex-1">
            <label htmlFor="journal-tags">Tags (Optional, comma-separated)</label>
            <input
              type="text"
              id="journal-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g., trekking, mountains, food"
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Cover Images (Optional)</label>
          <div className="journal-image-upload-area">
            {images.length > 0 && (
              <div className="uploaded-images-preview" style={{ marginBottom: "12px" }}>
                {images.map((imgBase64, index) => (
                  <div key={index} className="preview-image-container">
                    <img src={imgBase64} alt={`Cover Preview ${index + 1}`} className="preview-image" />
                    <button
                      type="button"
                      className="remove-preview-image-btn"
                      onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== index))}
                      disabled={isSubmitting}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <div
              className="upload-placeholder"
              onClick={() => !isSubmitting && document.getElementById("journal-file-input").click()}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              <span>Upload from PC</span>
            </div>

            <input
              type="file"
              id="journal-file-input"
              style={{ display: "none" }}
              accept="image/*"
              onChange={handleImageUpload}
              disabled={isSubmitting}
            />
          </div>
        </div>

        {folder && folder.visibility === "collaborative" && (
          <div className="form-group">
            <label htmlFor="journal-visibility">Journal Sharing Setting</label>
            <select
              id="journal-visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              disabled={isSubmitting}
            >
              <option value="public">Share with other travel partners in this folder (Public)</option>
              <option value="private">Visible only to me (Private)</option>
            </select>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="journal-content">Tale Body Content*</label>
          <textarea
            id="journal-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your experiences, routes, recommendations, and adventures in detail..."
            required
            disabled={isSubmitting}
          />
        </div>

        <div className="editor-actions">
          <button
            type="button"
            className="editor-btn cancel-btn"
            onClick={() => {
              if (isEditMode) {
                navigate(`/journals/${journalId}`);
              } else {
                navigate(`/folders/${folderId}`);
              }
            }}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="editor-btn submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving tale..." : isEditMode ? "Save Changes" : "Publish Tale"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateJournal;
