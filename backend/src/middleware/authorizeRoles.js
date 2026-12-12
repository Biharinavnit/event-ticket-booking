
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // Check whether the authenticated user's role is allowed.
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden: You do not have permission to access this resource",
      });
    }

    return next();
  };
};

module.exports = authorizeRoles;
