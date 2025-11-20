module.exports = function(requiredRoles) {
  return function(req, res, next) {
    if (!req.user || !req.user.role) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Normalize to array
    const allowed = Array.isArray(requiredRoles)
      ? requiredRoles
      : [requiredRoles];

    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient privileges" });
    }

    next();
  };
};
