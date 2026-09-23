const WorkerProfile = require("../models/WorkerProfile");
const User = require("../models/User");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");

const WORKER_STATUSES = ["pending", "approved", "rejected", "suspended"];

exports.getWorkers = asyncHandler(async (req, res) => {
  const { status } = req.query;
  if (status && !WORKER_STATUSES.includes(status)) {
    return fail(
      res,
      `Invalid status. Allowed values: ${WORKER_STATUSES.join(", ")}`
    );
  }

  const filter = status ? { status } : {};
  const workerProfiles = await WorkerProfile.find(filter)
    .populate("userId", "name email avatarUrl isActive")
    .populate("serviceCategory", "name slug icon")
    .sort({ createdAt: -1 });

  return ok(res, { workerProfiles });
});

exports.getWorkerApplications = asyncHandler(async (req, res) => {
  const workerProfiles = await WorkerProfile.find({ status: "pending" })
    .populate("userId", "name email avatarUrl")
    .populate("serviceCategory", "name slug");
  return ok(res, { workerProfiles });
});

const updateStatus = (status) =>
  asyncHandler(async (req, res) => {
    const profile = await WorkerProfile.findById(req.params.id);
    if (!profile) return fail(res, "Worker profile not found", 404);
    profile.status = status;
    if (status === "approved") profile.isAvailable = true;
    if (status !== "approved") profile.isAvailable = false;
    if (req.body.note !== undefined) profile.rejectionNote = req.body.note;
    await profile.save();
    return ok(res, { workerProfile: profile });
  });

exports.approveWorker = updateStatus("approved");
exports.rejectWorker = updateStatus("rejected");
exports.suspendWorker = updateStatus("suspended");
exports.activateWorker = updateStatus("approved");

exports.suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!user) return fail(res, "User not found", 404);
  return ok(res, { message: "Account suspended", user: user.toSafeJSON() });
});
