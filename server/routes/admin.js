const express = require("express");
const router = express.Router();

const User = require("../models/user");

// -----------------------------------------------------------------------------
// GET /api/admin/users
// Returns a list of all users (for admin UI)
// -----------------------------------------------------------------------------
router.get("/users", (req, res) => {
  const users = User.getAllUsers();
  res.json(users);
});

// -----------------------------------------------------------------------------
// POST /api/admin/promote/:username
// Promote a user to TA
// -----------------------------------------------------------------------------
router.post("/promote/:username", (req, res) => {
  const username = req.params.username;

  const user = User.findByUsername(username);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  user.role = "TA";
  User.updateUser(user);

  res.json({ message: "User promoted to TA", user });
});

// -----------------------------------------------------------------------------
// POST /api/admin/demote/:username
// Demote a TA back to Student
// -----------------------------------------------------------------------------
router.post("/demote/:username", (req, res) => {
  const username = req.params.username;

  const user = User.findByUsername(username);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  user.role = "Student";
  User.updateUser(user);

  res.json({ message: "User demoted to Student", user });
});

// -----------------------------------------------------------------------------
// POST /api/admin/reset-password/:username
// Reset any user's password
//
// Requirements:
// - Reset password to a value provided by admin
// - Set firstLogin = true (forces password change)
// -----------------------------------------------------------------------------
router.post("/reset-password/:username", async (req, res) => {
  const username = req.params.username;
  const { newPassword } = req.body;

  if (!newPassword) {
    return res.status(400).json({ error: "newPassword required" });
  }

  const user = User.findByUsername(username);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // Overwrite password
  await User.updatePassword(username, newPassword, true);

  res.json({ message: "Password reset successfully" });
});

module.exports = router;
