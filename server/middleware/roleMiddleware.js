// -----------------------------------------------------------------------------
// roleMiddleware(requiredRole)
// Returns a middleware function that checks whether the authenticated user
// has the required role. Used to protect admin-only or TA-only endpoints.
// -----------------------------------------------------------------------------

module.exports = function(requiredRole) {
    return function(req, res, next) {
      // req.user is injected by authMiddleware after decoding JWT
      if (!req.user || !req.user.role) {
        return res.status(403).json({ error: "Access denied" });
      }
  
      // Check if the user's role matches what the route requires
      if (req.user.role !== requiredRole) {
        return res.status(403).json({ error: "Insufficient privileges" });
      }
  
      next();
    };
  };
  