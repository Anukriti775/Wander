const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  inviteUser,
  getPendingInvites,
  respondToInvite,
  getFolderCollaborators,
} = require("../controllers/collaborationController");

// All routes require authentication
router.use(protect);

router.post("/invite", inviteUser);
router.get("/invites", getPendingInvites);
router.put("/invites/:id", respondToInvite);
router.get("/folder/:folderId", getFolderCollaborators);

module.exports = router;
