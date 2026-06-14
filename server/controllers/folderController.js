const Folder = require("../models/Folder");

// @desc    Create a new folder
// @route   POST /api/folders
// @access  Private
const createFolder = async (req, res) => {
  try {
    const { name, description, visibility } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Folder name is required." });
    }

    const folder = await Folder.create({
      name,
      description: description || "",
      owner: req.user._id,
      visibility: visibility || "private",
      collaborators: [],
    });

    res.status(201).json(folder);
  } catch (error) {
    console.error("Create folder error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get all folders owned by or shared with the user, or folders of a specific user
// @route   GET /api/folders
// @access  Private
const getFolders = async (req, res) => {
  try {
    const { username } = req.query;
    let query = {};

    if (username) {
      const User = require("../models/User");
      const user = await User.findOne({ username: username.toLowerCase() });
      if (!user) {
        return res.status(404).json({ message: "User not found." });
      }

      // If viewing someone else's profile, show only their public folders, 
      // or collaborative folders where the current user is a collaborator.
      if (user._id.toString() !== req.user._id.toString()) {
        query = {
          owner: user._id,
          $or: [
            { visibility: "public" },
            { visibility: "collaborative", collaborators: req.user._id }
          ]
        };
      } else {
        // Viewing own profile: show own folders
        query = {
          $or: [{ owner: req.user._id }, { collaborators: req.user._id }]
        };
      }
    } else {
      // Default: folders owned or shared with the logged-in user
      query = {
        $or: [{ owner: req.user._id }, { collaborators: req.user._id }]
      };
    }

    const folders = await Folder.find(query)
      .populate("owner", "fullName username avatar")
      .populate("collaborators", "fullName username avatar")
      .sort({ updatedAt: -1 });

    res.json(folders);
  } catch (error) {
    console.error("Get folders error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get folder by ID
// @route   GET /api/folders/:id
// @access  Private
const getFolderById = async (req, res) => {
  try {
    const folder = await Folder.findById(req.params.id)
      .populate("owner", "fullName username avatar")
      .populate("collaborators", "fullName username avatar");

    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Access control check
    const isOwner = folder.owner._id.toString() === req.user._id.toString();
    const isCollaborator = folder.collaborators.some(
      (c) => c._id.toString() === req.user._id.toString()
    );

    if (folder.visibility === "private" && !isOwner) {
      return res.status(403).json({ message: "Access denied. Private folder." });
    }

    if (folder.visibility === "collaborative" && !isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access denied. Not a collaborator." });
    }

    // Public folders are viewable by any authenticated user
    res.json(folder);
  } catch (error) {
    console.error("Get folder by ID error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Update folder details
// @route   PUT /api/folders/:id
// @access  Private
const updateFolder = async (req, res) => {
  try {
    const { name, description, visibility } = req.body;
    const folder = await Folder.findById(req.params.id);

    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Only owner can update folder settings
    if (folder.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. Only the owner can update settings." });
    }

    if (name && name.trim()) {
      folder.name = name;
    }
    if (description !== undefined) {
      folder.description = description;
    }
    if (visibility) {
      folder.visibility = visibility;
    }

    const updatedFolder = await folder.save();
    
    const populated = await updatedFolder.populate([
      { path: "owner", select: "fullName username avatar" },
      { path: "collaborators", select: "fullName username avatar" }
    ]);

    res.json(populated);
  } catch (error) {
    console.error("Update folder error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Delete a folder
// @route   DELETE /api/folders/:id
// @access  Private
const deleteFolder = async (req, res) => {
  try {
    const folder = await Folder.findById(req.params.id);

    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Only owner can delete
    if (folder.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. Only the owner can delete this folder." });
    }

    // Remove folder (Note: in the future, we should handle cascading deletes for journals inside this folder)
    await Folder.findByIdAndDelete(req.params.id);

    res.json({ message: "Folder deleted successfully." });
  } catch (error) {
    console.error("Delete folder error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Leave a collaborative folder
// @route   DELETE /api/folders/:id/leave
// @access  Private
const leaveFolder = async (req, res) => {
  try {
    const folder = await Folder.findById(req.params.id);

    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Check if user is a collaborator
    const isCollaborator = folder.collaborators.some(
      (cId) => cId.toString() === req.user._id.toString()
    );

    if (!isCollaborator) {
      return res.status(400).json({ message: "You are not a collaborator in this folder." });
    }

    // Remove user from collaborators list
    folder.collaborators = folder.collaborators.filter(
      (cId) => cId.toString() !== req.user._id.toString()
    );

    await folder.save();

    res.json({ message: "You have left the collaboration successfully." });
  } catch (error) {
    console.error("Leave folder error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

module.exports = {
  createFolder,
  getFolders,
  getFolderById,
  updateFolder,
  deleteFolder,
  leaveFolder,
};
