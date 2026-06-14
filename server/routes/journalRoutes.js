const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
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
} = require("../controllers/journalController");

// All routes require authentication
router.use(protect);

// Explore & Search routes (MUST be registered before parameterized routes like /:id)
router.get("/explore/trending", getTrendingJournals);
router.get("/explore/search", searchJournals);
router.get("/explore/top", getTopJournals);

// Journal routes
router.post("/", createJournal);
router.get("/:id", getJournalById);
router.put("/:id", updateJournal);
router.delete("/:id", deleteJournal);
router.get("/folder/:folderId", getJournalsInFolder);

// Like/Explore routes
router.put("/:id/explore", exploreJournal);
router.put("/:id/unexplore", unexploreJournal);

// Comment routes
router.post("/:id/comments", addComment);
router.get("/:id/comments", getJournalComments);
router.delete("/comments/:commentId", deleteComment);

module.exports = router;
