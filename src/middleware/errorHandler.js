// Centralized error handler — every controller can just `next(err)` or throw
// inside an asyncHandler-wrapped fn instead of hand-rolling try/catch blocks.
const errorHandler = (err, req, res, next) => {
  console.error("❌", err);

  if (err.name === "ValidationError") {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res
      .status(409)
      .json({ success: false, message: `${field} already in use` });
  }

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal server error",
  });
};

const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
};

// wraps async controllers so thrown errors reach errorHandler automatically
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { errorHandler, notFound, asyncHandler };
