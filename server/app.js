require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();

const User = require("./models/user");

// Initialize default admin account on server start
(async () => {
  const admin = User.findByUsername("admin");
  if (!admin) {
    await User.createUser({
      username: "admin",
      password: process.env.ADMIN_DEFAULT_PASSWORD,
      role: "Admin",
      firstLogin: true
    });
    console.log("Default admin user created");
  }
})();

app.use(cors());
app.use(express.json());

// -----------------------------------------------------------------------------
// Public routes (unauthenticated)
// -----------------------------------------------------------------------------
app.use("/api/open", require("./routes/open"));

// -----------------------------------------------------------------------------
// Authentication routes (login, first login password change, change password)
// -----------------------------------------------------------------------------
app.use("/api/auth", require("./routes/auth"));

// -----------------------------------------------------------------------------
// Student-only secure routes
// Requires:
// - valid JWT
// - role === "Student"
// -----------------------------------------------------------------------------
app.use(
  "/api/student",
  require("./middleware/authMiddleware"),
  require("./middleware/roleMiddleware")("Student"),
  require("./routes/student")
);

// -----------------------------------------------------------------------------
// TA (and Admin) secure routes
// Requires:
// - valid JWT
// - role === "TA" or "Admin"
// -----------------------------------------------------------------------------
app.use(
  "/api/secure",
  require("./middleware/authMiddleware"),
  require("./middleware/roleMiddleware")(["TA", "Admin"]),
  require("./routes/secure")
);

// -----------------------------------------------------------------------------
// Admin-only routes
// Requires:
// - valid JWT
// - role === "Admin"
// -----------------------------------------------------------------------------
app.use(
  "/api/admin",
  require("./middleware/authMiddleware"),
  require("./middleware/roleMiddleware")("Admin"),
  require("./routes/admin")
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
