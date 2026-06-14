const Journal = require("../models/Journal");
const Folder = require("../models/Folder");
const Comment = require("../models/Comment");

// ==========================================
//          JOURNAL CONTROLLERS
// ==========================================

// @desc    Create a new journal inside a folder
// @route   POST /api/journals
// @access  Private
const createJournal = async (req, res) => {
  try {
    const { title, content, folderId, location, tags, images, visibility } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Journal title is required." });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Journal content is required." });
    }
    if (!folderId) {
      return res.status(400).json({ message: "Folder ID is required." });
    }

    const folder = await Folder.findById(folderId);
    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Access control: Only owner or accepted collaborators can add journals
    const isOwner = folder.owner.toString() === req.user._id.toString();
    const isCollaborator = folder.collaborators.some(
      (cId) => cId.toString() === req.user._id.toString()
    );

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access denied. You cannot contribute to this folder." });
    }

    const journal = await Journal.create({
      title,
      content,
      author: req.user._id,
      folder: folderId,
      location: location || "",
      tags: tags || [],
      images: images || [],
      explores: [],
      visibility: visibility || "public",
    });

    res.status(201).json(journal);
  } catch (error) {
    console.error("Create journal error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get all journals inside a folder
// @route   GET /api/journals/folder/:folderId
// @access  Private
const getJournalsInFolder = async (req, res) => {
  try {
    const { folderId } = req.params;

    const folder = await Folder.findById(folderId);
    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Access control: Folder must be public, or user must be owner/collaborator
    const isOwner = folder.owner.toString() === req.user._id.toString();
    const isCollaborator = folder.collaborators.some(
      (cId) => cId.toString() === req.user._id.toString()
    );

    if (folder.visibility === "private" && !isOwner) {
      return res.status(403).json({ message: "Access denied. Private folder." });
    }

    if (folder.visibility === "collaborative" && !isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access denied. Not authorized." });
    }

    const journals = await Journal.find({
      folder: folderId,
      $or: [{ visibility: "public" }, { author: req.user._id }],
    })
      .populate("author", "fullName username avatar")
      .sort({ createdAt: -1 });

    res.json(journals);
  } catch (error) {
    console.error("Get journals in folder error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get journal by ID
// @route   GET /api/journals/:id
// @access  Private
const getJournalById = async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id)
      .populate("author", "fullName username avatar")
      .populate("folder", "name visibility owner collaborators");

    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    const folder = journal.folder;
    
    // Access control: Verify folder visibility permissions
    const isOwner = folder.owner.toString() === req.user._id.toString();
    const isCollaborator = folder.collaborators.some(
      (cId) => cId.toString() === req.user._id.toString()
    );

    if (folder.visibility === "private" && !isOwner) {
      return res.status(403).json({ message: "Access denied. Private journal." });
    }

    if (folder.visibility === "collaborative" && !isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access denied. Not authorized." });
    }

    // Journal visibility: private journals visible only to author
    if (journal.visibility === "private" && journal.author._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. Private journal." });
    }

    res.json(journal);
  } catch (error) {
    console.error("Get journal by ID error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Update a journal
// @route   PUT /api/journals/:id
// @access  Private
const updateJournal = async (req, res) => {
  try {
    const { title, content, location, tags, images, visibility } = req.body;
    const journal = await Journal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    // Only the author can update their own journal entry
    if (journal.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. You can only edit your own journals." });
    }

    if (title && title.trim()) journal.title = title;
    if (content && content.trim()) journal.content = content;
    if (location !== undefined) journal.location = location;
    if (tags) journal.tags = tags;
    if (images) journal.images = images;
    if (visibility !== undefined) journal.visibility = visibility;

    const updatedJournal = await journal.save();
    const populated = await updatedJournal.populate("author", "fullName username avatar");

    res.json(populated);
  } catch (error) {
    console.error("Update journal error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Delete a journal
// @route   DELETE /api/journals/:id
// @access  Private
const deleteJournal = async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    // Only the author can delete their own journal entry
    if (journal.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. You can only delete your own journals." });
    }

    await Journal.findByIdAndDelete(req.params.id);
    
    // Cascade delete comments on this journal
    await Comment.deleteMany({ journal: req.params.id });

    res.json({ message: "Journal and its comments deleted successfully." });
  } catch (error) {
    console.error("Delete journal error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Explore (like) a journal
// @route   PUT /api/journals/:id/explore
// @access  Private
const exploreJournal = async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    // Add user ID to explores if not already present
    if (!journal.explores.includes(req.user._id)) {
      journal.explores.push(req.user._id);
      await journal.save();
    }

    res.json({ exploresCount: journal.explores.length, explores: journal.explores });
  } catch (error) {
    console.error("Explore journal error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Unexplore (unlike) a journal
// @route   PUT /api/journals/:id/unexplore
// @access  Private
const unexploreJournal = async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    // Remove user ID from explores list
    journal.explores = journal.explores.filter(
      (id) => id.toString() !== req.user._id.toString()
    );

    await journal.save();

    res.json({ exploresCount: journal.explores.length, explores: journal.explores });
  } catch (error) {
    console.error("Unexplore journal error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get trending public journals
// @route   GET /api/journals/explore/trending
// @access  Private
const getTrendingJournals = async (req, res) => {
  try {
    const publicOrCollabFolders = await Folder.find({ 
      visibility: { $in: ["public", "collaborative"] } 
    }).select("_id");
    const folderIds = publicOrCollabFolders.map((f) => f._id);

    const journals = await Journal.aggregate([
      { $match: { folder: { $in: folderIds }, visibility: "public" } },
      { $addFields: { exploresCount: { $size: "$explores" } } },
      { $sort: { exploresCount: -1, createdAt: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "users",
          localField: "author",
          foreignField: "_id",
          as: "author"
        }
      },
      { $unwind: "$author" },
      {
        $lookup: {
          from: "folders",
          localField: "folder",
          foreignField: "_id",
          as: "folder"
        }
      },
      { $unwind: "$folder" },
      {
        $project: {
          _id: 1,
          title: 1,
          content: 1,
          location: 1,
          tags: 1,
          images: 1,
          explores: 1,
          createdAt: 1,
          updatedAt: 1,
          exploresCount: 1,
          "author._id": 1,
          "author.fullName": 1,
          "author.username": 1,
          "author.avatar": 1,
          "folder._id": 1,
          "folder.name": 1,
        }
      }
    ]);

    res.json(journals);
  } catch (error) {
    console.error("Get trending journals error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Search public journals by query or tag
// @route   GET /api/journals/explore/search
// @access  Private
const searchJournals = async (req, res) => {
  try {
    const { q, tag } = req.query;
    const User = require("../models/User");

    const publicOrCollabFolders = await Folder.find({ 
      visibility: { $in: ["public", "collaborative"] } 
    }).select("_id");
    const folderIds = publicOrCollabFolders.map((f) => f._id);

    let query = { folder: { $in: folderIds }, visibility: "public" };

    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), "i");
      query.$or = [
        { title: regex },
        { location: regex },
        { content: regex }
      ];
    }

    if (tag && tag.trim()) {
      query.tags = tag.trim().toLowerCase();
    }

    const journals = await Journal.find(query)
      .populate("author", "fullName username avatar")
      .populate("folder", "name")
      .sort({ createdAt: -1 });

    // Search people matching the query
    let users = [];
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), "i");
      users = await User.find({
        $or: [
          { username: regex },
          { fullName: regex }
        ]
      }).select("fullName username avatar bio");
    }

    res.json({ journals, users });
  } catch (error) {
    console.error("Search journals error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// ==========================================
//          COMMENT CONTROLLERS
// ==========================================

// @desc    Add a comment to a journal
// @route   POST /api/journals/:id/comments
// @access  Private
const addComment = async (req, res) => {
  try {
    const { content, parentComment } = req.body;
    const journalId = req.params.id;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Comment content cannot be empty." });
    }

    const journal = await Journal.findById(journalId).populate("folder", "visibility owner collaborators");
    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    const folder = journal.folder;

    // Access check: User must be allowed to view the journal folder
    const isOwner = folder.owner.toString() === req.user._id.toString();
    const isCollaborator = folder.collaborators.some(
      (cId) => cId.toString() === req.user._id.toString()
    );

    if (folder.visibility === "private" && !isOwner) {
      return res.status(403).json({ message: "Access denied. Private journal." });
    }
    if (folder.visibility === "collaborative" && !isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access denied. Not authorized." });
    }

    const comment = await Comment.create({
      journal: journalId,
      author: req.user._id,
      content,
      parentComment: parentComment || null,
    });

    const populated = await comment.populate("author", "fullName username avatar");

    res.status(201).json(populated);
  } catch (error) {
    console.error("Add comment error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get comments for a journal
// @route   GET /api/journals/:id/comments
// @access  Private
const getJournalComments = async (req, res) => {
  try {
    const journalId = req.params.id;

    const journal = await Journal.findById(journalId).populate("folder", "visibility owner collaborators");
    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    const folder = journal.folder;

    // Access check
    const isOwner = folder.owner.toString() === req.user._id.toString();
    const isCollaborator = folder.collaborators.some(
      (cId) => cId.toString() === req.user._id.toString()
    );

    if (folder.visibility === "private" && !isOwner) {
      return res.status(403).json({ message: "Access denied." });
    }
    if (folder.visibility === "collaborative" && !isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access denied." });
    }

    const comments = await Comment.find({ journal: journalId })
      .populate("author", "fullName username avatar")
      .sort({ createdAt: 1 });

    res.json(comments);
  } catch (error) {
    console.error("Get comments error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Delete a comment
// @route   DELETE /api/journals/comments/:commentId
// @access  Private
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    // Load the journal to see who the author of the journal is
    const journal = await Journal.findById(comment.journal);
    if (!journal) {
      return res.status(404).json({ message: "Journal not found." });
    }

    // Only the author or the journal owner can delete the comment
    const isCommentAuthor = comment.author.toString() === req.user._id.toString();
    const isJournalOwner = journal.author.toString() === req.user._id.toString();

    if (!isCommentAuthor && !isJournalOwner) {
      return res.status(403).json({ message: "Access denied. You are not authorized to delete this comment." });
    }

    // Cascade delete any child replies
    await Comment.deleteMany({ parentComment: req.params.commentId });
    await Comment.findByIdAndDelete(req.params.commentId);

    res.json({ message: "Comment deleted successfully." });
  } catch (error) {
    console.error("Delete comment error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get top journals based on total explores/likes
// @route   GET /api/journals/explore/top
// @access  Private
const getTopJournals = async (req, res) => {
  try {
    const User = require("../models/User");
    const publicOrCollabFolders = await Folder.find({ 
      visibility: { $in: ["public", "collaborative"] } 
    }).select("_id");
    const folderIds = publicOrCollabFolders.map((f) => f._id);

    const topJournals = await Journal.aggregate([
      // Only match public journals
      { $match: { folder: { $in: folderIds }, visibility: "public" } },
      // Project exploresCount
      { $addFields: { exploresCount: { $size: "$explores" } } },
      // Sort by exploresCount descending
      { $sort: { exploresCount: -1, createdAt: -1 } },
      // Limit to top 5
      { $limit: 5 },
      // Join with User collection to get author details
      {
        $lookup: {
          from: "users",
          localField: "author",
          foreignField: "_id",
          as: "author",
        },
      },
      { $unwind: "$author" },
      // Project clean output fields
      {
        $project: {
          _id: 1,
          title: 1,
          exploresCount: 1,
          location: 1,
          "author._id": 1,
          "author.fullName": 1,
          "author.username": 1,
          "author.avatar": 1,
        },
      },
    ]);

    res.json(topJournals);
  } catch (error) {
    console.error("Get top journals error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

module.exports = {
  createJournal,
  getJournalsInFolder,
  getJournalById,
  updateJournal,
  deleteJournal,
  exploreJournal,
  unexploreJournal,
  getTrendingJournals,
  searchJournals,
  addComment,
  getJournalComments,
  deleteComment,
  getTopJournals,
};
