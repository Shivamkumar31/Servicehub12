const mongoose = require("mongoose");
const User = require("../models/User");
const WorkerProfile = require("../models/WorkerProfile");
const Category = require("../models/Category");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");

exports.applyAsWorker = asyncHandler(async (req, res) => {
  const { categoryId, experience, description, address, lat, lng } = req.body;
  if (!categoryId || !address || lat === undefined || lng === undefined) {
    return fail(res, "categoryId, address, lat and lng are required");
  }
  if (!mongoose.isValidObjectId(categoryId)) return fail(res, "Invalid category id");

  const existing = await WorkerProfile.findOne({ userId: req.user.id });
  if (existing) return fail(res, "Worker profile already exists", 409);

  const category = await Category.findOne({ _id: categoryId, isActive: true });
  if (!category) return fail(res, "Invalid category", 400);

  const profile = await WorkerProfile.create({
    userId: req.user.id,
    serviceCategory: category._id,
    experienceYears: Number(experience) || 0,
    description: description || "",
    photoUrl: req.file?.path || null,
    address,
    location: { latitude: Number(lat), longitude: Number(lng) },
  });

  return ok(res, { workerProfile: profile }, 201);
});

exports.getWorkerProfile = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ userId: req.user.id }).populate(
    "serviceCategory",
    "name slug icon"
  );
  if (!profile) return fail(res, "Worker profile not found", 404);
  return ok(res, { workerProfile: profile });
});

exports.updateWorkerProfile = asyncHandler(async (req, res) => {
  const { experienceYears, description, address, latitude, longitude } = req.body;
  const profile = await WorkerProfile.findOne({ userId: req.user.id });
  if (!profile) return fail(res, "Worker profile not found", 404);

  if (experienceYears !== undefined) profile.experienceYears = Number(experienceYears);
  if (description !== undefined) profile.description = description;
  if (address !== undefined) profile.address = address;
  if (latitude !== undefined) profile.location.latitude = Number(latitude);
  if (longitude !== undefined) profile.location.longitude = Number(longitude);
  await profile.save();
  return ok(res, { workerProfile: profile });
});

exports.updateWorkerPhoto = asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, "photo is required");
  const profile = await WorkerProfile.findOneAndUpdate(
    { userId: req.user.id },
    { photoUrl: req.file.path },
    { new: true }
  );
  if (!profile) return fail(res, "Worker profile not found", 404);
  return ok(res, { workerProfile: profile });
});

exports.updateAvailability = asyncHandler(async (req, res) => {
  if (typeof req.body.isAvailable !== "boolean") {
    return fail(res, "isAvailable must be a boolean");
  }
  req.workerProfile.isAvailable = req.body.isAvailable;
  await req.workerProfile.save();
  return ok(res, { workerProfile: req.workerProfile });
});

exports.getNearbyWorkers = asyncHandler(async (req, res) => {
  const { service, lat, lng, radiusKm = 25 } = req.query;
  const match = { status: "approved", isAvailable: true };
  if (service) {
    if (!mongoose.isValidObjectId(service)) return fail(res, "Invalid category id");
    match.serviceCategory = new mongoose.Types.ObjectId(service);
  }

  const profiles = await WorkerProfile.find(match)
    .populate("userId", "name avatarUrl")
    .populate("serviceCategory", "name slug icon");
  const hasCoordinates = lat !== undefined && lng !== undefined;
  const requestedLat = Number(lat);
  const requestedLng = Number(lng);
  const workers = profiles
    .map((profile) => {
      const worker = profile.toObject();
      if (hasCoordinates) {
        const latDelta = (profile.location.latitude - requestedLat) * 111;
        const lngDelta =
          (profile.location.longitude - requestedLng) *
          111 *
          Math.cos((requestedLat * Math.PI) / 180);
        worker.distanceKm = Math.sqrt(latDelta ** 2 + lngDelta ** 2);
      }
      return worker;
    })
    .filter((worker) => !hasCoordinates || worker.distanceKm <= Number(radiusKm))
    .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
  return ok(res, { workers });
});

exports.getWorkerById = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findById(req.params.id)
    .populate("userId", "name avatarUrl")
    .populate("serviceCategory", "name slug icon");
  if (!profile || profile.status !== "approved") {
    return fail(res, "Worker not found", 404);
  }
  return ok(res, { workerProfile: profile });
});
