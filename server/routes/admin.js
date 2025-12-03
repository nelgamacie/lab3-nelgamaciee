const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();




const User = require("../models/user");




// -----------------------------------------------------------------------------
// MIDDLEWARE: Only admins can access these routes
// -----------------------------------------------------------------------------
router.use((req, res, next) => {
if (!req.user || req.user.role !== "Admin") {
  return res.status(403).json({ error: "Admin access required" });
}
next();
});




// -----------------------------------------------------------------------------
// GET /api/admin/users
// Return all users (for admin UI)
// -----------------------------------------------------------------------------
router.get("/users", (req, res) => {
const users = User.getAllUsers();
res.json(users);
});




// -----------------------------------------------------------------------------
// POST /api/admin/add-ta
// Create a new TA user
//
// Body:
//   username
//   password
// -----------------------------------------------------------------------------
router.post("/add-ta", async (req, res) => {
const { username, password, email } = req.body;




if (!username || !password)
  return res.status(400).json({ error: "Missing username or password" });




const existing = User.findByUsername(username);
if (existing)
  return res.status(409).json({ error: "Username already exists" });




await User.createUser({
  username,
  password,
  role: "TA",
  firstLogin: true, // Must change password on first login
  email // Optional email field
});




res.json({ message: "TA created successfully" });
});




// -----------------------------------------------------------------------------
// POST /api/admin/remove-ta/:username
// Remove TA user (cannot remove Admin or students)
// -----------------------------------------------------------------------------
router.delete("/remove-ta/:username", (req, res) => {
const username = req.params.username;




const user = User.findByUsername(username);




if (!user) {
  return res.status(404).json({ error: "User not found" });
}




if (user.role !== "TA") {
  return res.status(409).json({ error: "Only TA accounts can be removed" });
}




User.deleteUser(username);




res.json({ message: "TA removed successfully" });
});








// -----------------------------------------------------------------------------
// POST /api/admin/reset-password
// Reset ANY user’s password
//
// Body:
//   username
//   password   (new password)
//
// Must set firstLogin = true
// -----------------------------------------------------------------------------
router.post("/reset-password", async (req, res) => {
const { username, password } = req.body;




if (!username || !password)
  return res.status(400).json({ error: "Username and new password required" });




const user = User.findByUsername(username);
if (!user) return res.status(404).json({ error: "User not found" });




// Prevent setting same password
const isSame = await bcrypt.compare(password, user.password);
if (isSame)
  return res.status(400).json({
    error: "New password cannot be the same as the old password",
  });




const hashed = await bcrypt.hash(password, 10);




// Save updated user properly
User.updateUser({
  ...user,
  password: hashed,
  firstLogin: true
});




res.json({
  message: "Password reset successfully. User must change it on next login."
});
});








// -----------------------------------------------------------------------------
// POST /api/admin/set-role
// Admin can change a user's role: Student → TA, TA → Student, etc.
// -----------------------------------------------------------------------------
router.post("/set-role", (req, res) => {
 const { username, role } = req.body;




if (!username || !role)
  return res.status(400).json({ error: "Missing username or role" });




const validRoles = ["Admin", "TA", "Student"];
if (!validRoles.includes(role))
  return res.status(400).json({ error: "Invalid role" });




 const user = User.findByUsername(username);
 if (!user) return res.status(404).json({ error: "User not found" });


 // Use model helper to change role safely
 const updated = User.setRole(username, role);
 if (!updated) {
   return res.status(500).json({ error: "Failed to update role" });
 }




res.json({ message: `Role updated to ${role}` });
});




module.exports = router;




