const express = require("express");
const router = express.Router();
const { signup, login, forgotPassword, resetPassword, resetPasswordWithPin } = require("../controllers/authController");

router.post("/signup", signup);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.post("/reset-password-with-pin", resetPasswordWithPin);

module.exports = router;
