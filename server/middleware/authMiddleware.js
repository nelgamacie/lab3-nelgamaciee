const jwt = require("jsonwebtoken");

// -----------------------------------------------------------------------------
// Authentication middleware
// Validates that a request contains a valid JWT in the Authorization header.
// Required for all endpoints under /api/secure and /api/admin.
// -----------------------------------------------------------------------------

module.exports = function (req, res, next) {
  const authHeader = req.headers.authorization;

  // The Authorization header must exist
  if (!authHeader) {
    return res.status(401).json({ error: "Authorization header missing" });
  }

  // Expected format: "Bearer <token>"
  const token = authHeader.split(" ")[1];

  // Token must exist after splitting
  if (!token) {
    return res.status(401).json({ error: "Token missing" });
  }

  try {
    // Verify token and decode payload
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user data to request for downstream handlers
    req.user = decoded;

    next(); // Move to next handler
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};
