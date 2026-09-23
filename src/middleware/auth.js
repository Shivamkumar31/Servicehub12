const { verifyToken } = require("../utils/jwt");
const User = require("../models/User");
const WorkerProfile = require("../models/WorkerProfile");
const { fail } = require("../utils/response");

/**
 * authenticate: verifies JWT, re-fetches a lightweight user doc from DB
 * (so a suspended/deactivated account or role change takes effect immediately,
 * not just at token-issue time) and attaches it as req.user.
 * IMPORTANT: downstream code must use req.user.id, never trust userId from
 * params/body for "who am I" checks.
 */
const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) return fail(res, "Missing or invalid Authorization header", 401);

    const decoded = verifyToken(token);

    const user = await User.findById(decoded.userId).select("role isActive");

    if (!user || !user.isActive) {
      return fail(res, "Account not found or deactivated", 401);
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (err) {
    return fail(res, "Invalid or expired token", 401);
  }
};

const requireApprovedWorker = async (req, res, next) => {
  try {
    if (!req.user) return fail(res, "Not authenticated", 401);
    const profile = await WorkerProfile.findOne({
      userId: req.user.id,
      status: "approved",
    });
    if (!profile) return fail(res, "Approved worker access required", 403);
    req.workerProfile = profile;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate, requireApprovedWorker };
