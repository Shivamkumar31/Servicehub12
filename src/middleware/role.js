const { fail } = require("../utils/response");

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return fail(res, "Not authenticated", 401);

  if (!allowedRoles.includes(req.user.role)) {
    return fail(res, "You do not have permission to perform this action", 403);
  }
  next();
};

const requireAdmin = requireRole("admin");

module.exports = { requireRole, requireAdmin };
