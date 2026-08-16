const { fail } = require("../utils/response");

// requireRole("WORKER") or requireRole("WORKER", "ADMIN") -> any-of match
const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return fail(res, "Not authenticated", 401);

  const hasRole = req.user.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    return fail(res, "You do not have permission to perform this action", 403);
  }
  next();
};

// Extra guard specifically for worker actions: must also be VERIFIED,
// not just have the WORKER role (PENDING/REJECTED workers can't accept jobs)
const requireVerifiedWorker = (req, res, next) => {
  if (!req.user?.roles.includes("WORKER")) {
    return fail(res, "Worker access only", 403);
  }
  if (req.user.workerVerificationStatus !== "VERIFIED") {
    return fail(
      res,
      `Worker account is ${req.user.workerVerificationStatus || "not set up"} — verification required`,
      403
    );
  }
  next();
};

module.exports = { requireRole, requireVerifiedWorker };
