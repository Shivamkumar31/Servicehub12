const { verifyToken } = require("../utils/jwt");
const User = require("../models/User");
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

    const user = await User.findById(decoded.userId).select(
      "roles isActive workerProfile.verification.status"
    );

    if (!user || !user.isActive) {
      return fail(res, "Account not found or deactivated", 401);
    }

    req.user = {
      id: user._id.toString(),
      roles: user.roles,
      workerVerificationStatus: user.workerProfile?.verification?.status || null,
    };

    next();
  } catch (err) {
    return fail(res, "Invalid or expired token", 401);
  }
};

module.exports = { authenticate };
