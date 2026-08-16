const User = require("../models/User");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");

// GET /api/v1/admin/workers/pending  (protected ADMIN)
exports.getPendingWorkers = asyncHandler(async (req, res) => {
  const workers = await User.find({
    roles: "WORKER",
    "workerProfile.verification.status": "PENDING",
  }).populate("workerProfile.category", "name");
  return ok(res, { workers: workers.map((w) => w.toSafeJSON()) });
});

// PATCH /api/v1/admin/workers/:id/verify  { status: "VERIFIED" | "REJECTED", note? }
exports.reviewWorker = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  if (!["VERIFIED", "REJECTED"].includes(status)) {
    return fail(res, "status must be VERIFIED or REJECTED");
  }

  const worker = await User.findOne({ _id: req.params.id, roles: "WORKER" });
  if (!worker) return fail(res, "Worker not found", 404);

  worker.workerProfile.verification.status = status;
  worker.workerProfile.verification.note = note || "";
  worker.workerProfile.verification.verifiedAt = status === "VERIFIED" ? new Date() : null;
  await worker.save();

  return ok(res, { worker: worker.toSafeJSON() });
});

// PATCH /api/v1/admin/users/:id/suspend  (protected ADMIN)
exports.suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!user) return fail(res, "User not found", 404);
  return ok(res, { message: "User suspended", user: user.toSafeJSON() });
});
