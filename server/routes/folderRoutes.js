const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  createFolder,
  getFolders,
  getFolderById,
  updateFolder,
  deleteFolder,
  leaveFolder,
} = require("../controllers/folderController");

// All routes here require authentication
router.use(protect);

router.post("/", createFolder);
router.get("/", getFolders);
router.get("/:id", getFolderById);
router.put("/:id", updateFolder);
router.delete("/:id", deleteFolder);
router.delete("/:id/leave", leaveFolder);

module.exports = router;
