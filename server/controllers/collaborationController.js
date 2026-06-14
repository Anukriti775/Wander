const Folder = require("../models/Folder");
const User = require("../models/User");
const Collaboration = require("../models/Collaboration");

// @desc    Invite a user to a collaborative folder
// @route   POST /api/collaborations/invite
// @access  Private
const inviteUser = async (req, res) => {
  try {
    const { folderId } = req.body;
    const usernameOrEmail = req.body.usernameOrEmail || req.body.inviteeIdentifier;

    if (!folderId || !usernameOrEmail || !usernameOrEmail.trim()) {
      return res.status(400).json({ message: "Folder ID and username or email are required." });
    }

    const folder = await Folder.findById(folderId);
    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Only the folder owner can invite collaborators
    if (folder.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. Only the owner can invite collaborators." });
    }

    // Folder must have collaborative visibility
    if (folder.visibility !== "collaborative") {
      return res.status(400).json({ message: "You can only invite collaborators to folders with 'collaborative' visibility." });
    }

    // Find target user by username or email
    const cleanSearch = usernameOrEmail.trim().toLowerCase();
    const targetUser = await User.findOne({
      $or: [
        { email: cleanSearch },
        { username: cleanSearch.replace(/^@/, "") } // handle optional leading '@'
      ]
    });

    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    // Check if owner is inviting themselves
    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot invite yourself as a collaborator." });
    }

    // Check if user is already a collaborator
    const alreadyCollaborator = folder.collaborators.some(
      (cId) => cId.toString() === targetUser._id.toString()
    );
    if (alreadyCollaborator) {
      return res.status(400).json({ message: "This user is already a collaborator in this folder." });
    }

    // Check if invite is already pending or rejected/accepted
    const existingInvite = await Collaboration.findOne({
      folder: folderId,
      receiver: targetUser._id
    });

    if (existingInvite) {
      if (existingInvite.status === "pending") {
        return res.status(400).json({ message: "An invitation is already pending for this user." });
      }
      // If previously rejected, we can allow re-sending by resetting to pending
      existingInvite.status = "pending";
      existingInvite.sender = req.user._id;
      await existingInvite.save();
      return res.json({ message: "Invitation resent successfully.", invite: existingInvite });
    }

    // Create new invitation
    const invite = await Collaboration.create({
      folder: folderId,
      sender: req.user._id,
      receiver: targetUser._id,
      status: "pending",
    });

    res.status(201).json({ message: "Invitation sent successfully.", invite });
  } catch (error) {
    console.error("Invite user error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get all pending invites for the logged-in user
// @route   GET /api/collaborations/invites
// @access  Private
const getPendingInvites = async (req, res) => {
  try {
    const invites = await Collaboration.find({
      receiver: req.user._id,
      status: "pending",
    })
      .populate({
        path: "folder",
        select: "name description",
        populate: { path: "owner", select: "fullName username avatar" }
      })
      .populate("sender", "fullName username avatar")
      .sort({ createdAt: -1 });

    res.json(invites);
  } catch (error) {
    console.error("Get pending invites error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Accept or reject a collaboration invite
// @route   PUT /api/collaborations/invites/:id
// @access  Private
const respondToInvite = async (req, res) => {
  try {
    const { status } = req.body;
    const inviteId = req.params.id;

    if (!status || !["accepted", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be either 'accepted' or 'rejected'." });
    }

    const invite = await Collaboration.findById(inviteId);
    if (!invite) {
      return res.status(404).json({ message: "Invitation not found." });
    }

    // Verify invite recipient matches current user
    if (invite.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. This invitation is not for you." });
    }

    // Verify invite is still pending
    if (invite.status !== "pending") {
      return res.status(400).json({ message: `This invitation has already been ${invite.status}.` });
    }

    if (status === "accepted") {
      const folder = await Folder.findById(invite.folder);
      if (!folder) {
        // Folder might have been deleted
        invite.status = "rejected";
        await invite.save();
        return res.status(404).json({ message: "Folder no longer exists. Invitation cancelled." });
      }

      // Add to folder collaborators list if not already there
      const isAlreadyCollaborator = folder.collaborators.some(
        (cId) => cId.toString() === req.user._id.toString()
      );

      if (!isAlreadyCollaborator) {
        folder.collaborators.push(req.user._id);
        await folder.save();
      }

      invite.status = "accepted";
    } else {
      invite.status = "rejected";
    }

    await invite.save();

    res.json({ message: `Invitation ${status} successfully.`, invite });
  } catch (error) {
    console.error("Respond to invite error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get folder collaborators and pending invites list
// @route   GET /api/collaborations/folder/:folderId
// @access  Private
const getFolderCollaborators = async (req, res) => {
  try {
    const { folderId } = req.params;

    const folder = await Folder.findById(folderId)
      .populate("owner", "fullName username avatar")
      .populate("collaborators", "fullName username avatar");

    if (!folder) {
      return res.status(404).json({ message: "Folder not found." });
    }

    // Access control: User must be owner or collaborator
    const isOwner = folder.owner._id.toString() === req.user._id.toString();
    const isCollaborator = folder.collaborators.some(
      (c) => c._id.toString() === req.user._id.toString()
    );

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access denied. Not authorized to view collaborators." });
    }

    // Get all pending invites for this folder
    const pendingInvites = await Collaboration.find({
      folder: folderId,
      status: "pending",
    }).populate("receiver", "fullName username email avatar");

    res.json({
      owner: folder.owner,
      collaborators: folder.collaborators,
      pendingInvites,
    });
  } catch (error) {
    console.error("Get folder collaborators error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

module.exports = {
  inviteUser,
  getPendingInvites,
  respondToInvite,
  getFolderCollaborators,
};
