const User = require("../models/User");
const Booking = require("../models/Booking");
const WorkerProfile = require("../models/WorkerProfile");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");

// Allowed status transitions — worker moves it forward, user can cancel while PENDING
const TRANSITIONS = {
  PENDING: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["IN_PROGRESS"],
  IN_PROGRESS: ["COMPLETED"],
  REJECTED: [],
  COMPLETED: [],
  CANCELLED: [],
};

// POST /api/v1/bookings  (protected USER)
// serviceAddress/lat/lng optional -> defaults to the user's saved profile location
exports.createBooking = asyncHandler(async (req, res) => {
  const { workerId, serviceDate, serviceTime, notes, serviceAddress, lat, lng } = req.body;

  if (!workerId || !serviceDate || !serviceTime) {
    return fail(res, "workerId, serviceDate and serviceTime are required");
  }

  const worker = await WorkerProfile.findOne({
    $or: [{ _id: workerId }, { userId: workerId }],
    status: "approved",
    isAvailable: true,
  });
  if (!worker) {
    return fail(res, "Worker not found or not verified", 404);
  }

  if (worker.userId.toString() === req.user.id) {
    return fail(res, "You cannot book your own worker profile", 400);
  }

  const me = await User.findById(req.user.id);

  const address = serviceAddress || me.customerProfile?.address;
  const coords =
    lat !== undefined && lng !== undefined
      ? [Number(lng), Number(lat)]
      : me.customerProfile?.location?.coordinates?.length
      ? me.customerProfile.location.coordinates
      : null;

  if (!address || !coords) {
    return fail(res, "No service address available — provide one or save a profile location first");
  }

  const booking = await Booking.create({
    userId: req.user.id,
    workerId: worker.userId,
    categoryId: worker.serviceCategory,
    serviceDate,
    serviceTime,
    serviceAddress: address,
    serviceLocation: { type: "Point", coordinates: coords },
    notes: notes || "",
  });

  return ok(res, { booking }, 201);
});

// GET /api/v1/bookings/my  (protected USER) — req.user.id only, never a param
exports.getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .populate("workerId", "name avatarUrl")
    .populate("categoryId", "name icon");
  return ok(res, { bookings });
});

// GET /api/v1/workers/me/bookings  (protected WORKER) — req.user.id only
exports.getWorkerBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ workerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate("userId", "name avatarUrl")
    .populate("categoryId", "name icon");
  return ok(res, { bookings });
});

// GET /api/v1/bookings/:id  (protected — only the customer or worker on this booking)
exports.getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("userId", "name avatarUrl phone")
    .populate("workerId", "name avatarUrl")
    .populate("categoryId", "name icon");

  if (!booking) return fail(res, "Booking not found", 404);

  const isOwner = booking.userId._id.toString() === req.user.id;
  const isWorker = booking.workerId._id.toString() === req.user.id;
  if (!isOwner && !isWorker && req.user.role !== "admin") {
    return fail(res, "Not authorized to view this booking", 403);
  }

  return ok(res, { booking });
});

// PATCH /api/v1/bookings/:id/status  { status }  (protected WORKER, own booking only)
exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const requestedStatus = req.body?.status;
  const status =
    typeof requestedStatus === "string"
      ? requestedStatus.trim().toUpperCase()
      : requestedStatus;
  const booking = await Booking.findById(req.params.id);
  if (!booking) return fail(res, "Booking not found", 404);

  if (booking.workerId.toString() !== req.user.id) {
    return fail(res, "Not authorized to update this booking", 403);
  }

  const allowed = TRANSITIONS[booking.status] || [];
  if (!allowed.includes(status)) {
    return fail(
      res,
      `Cannot move booking from ${booking.status} to ${status}. Allowed: ${allowed.join(", ") || "none"}`
    );
  }

  booking.status = status;
  await booking.save();
  return ok(res, { booking });
});

const setBookingStatus = (status) =>
  asyncHandler(async (req, res) => {
    req.body.status = status;
    return exports.updateBookingStatus(req, res);
  });

exports.acceptBooking = setBookingStatus("ACCEPTED");
exports.rejectBooking = setBookingStatus("REJECTED");
exports.completeBooking = setBookingStatus("COMPLETED");

// PATCH /api/v1/bookings/:id/cancel  (protected USER, own booking, only while PENDING)
exports.cancelBooking = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) return fail(res, "Booking not found", 404);

  if (booking.userId.toString() !== req.user.id) {
    return fail(res, "Not authorized to cancel this booking", 403);
  }
  if (booking.status !== "PENDING") {
    return fail(res, `Cannot cancel a booking that is already ${booking.status}`);
  }

  booking.status = "CANCELLED";
  booking.cancellationReason = reason || "";
  await booking.save();
  return ok(res, { booking });
});
