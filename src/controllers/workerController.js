const mongoose = require("mongoose");
const User = require("../models/User");
const Category = require("../models/Category");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");

// POST /api/v1/workers/apply  (protected, any logged-in USER)
// Adds a workerProfile to the SAME account + adds "WORKER" role, status PENDING.
// Multer (Cloudinary) puts the uploaded file on req.file.
exports.applyAsWorker = asyncHandler(async (req, res) => {
  const { categoryId, experience, description, address, lat, lng } = req.body;

  if (!categoryId || !address || lat === undefined || lng === undefined) {
    return fail(res, "categoryId, address, lat and lng are required");
  }

  const category = await Category.findById(categoryId);
  if (!category || !category.isActive) {
    return fail(res, "Invalid category", 400);
  }

  const user = await User.findById(req.user.id);
  if (!user) return fail(res, "User not found", 404);

  if (user.roles.includes("WORKER") && user.workerProfile?.verification?.status === "PENDING") {
    return fail(res, "Worker application already pending review", 409);
  }

  user.roles = Array.from(new Set([...user.roles, "WORKER"]));
  user.address = address;
  user.location = { type: "Point", coordinates: [Number(lng), Number(lat)] };
  user.workerProfile = {
    category: category._id,
    experience: Number(experience) || 0,
    description: description || "",
    photoUrl: req.file ? req.file.path : user.workerProfile?.photoUrl || null,
    photoPublicId: req.file ? req.file.filename : user.workerProfile?.photoPublicId || null,
    verification: { status: "PENDING", note: "", verifiedAt: null },
    availability: { isAvailable: true },
    rating: 0,
    totalReviews: 0,
    totalJobs: 0,
  };

  await user.save();
  return ok(res, { user: user.toSafeJSON() }, 201);
});

// GET /api/v1/workers/nearby?category=&lat=&lng=&radiusKm=
// Public. Only returns VERIFIED, active, available workers — uses Mongo
// 2dsphere geo query instead of pulling everything and looping in JS.
exports.getNearbyWorkers = asyncHandler(async (req, res) => {
  const { category, lat, lng, radiusKm = 25 } = req.query;

  const match = {
    roles: "WORKER",
    isActive: true,
    "workerProfile.verification.status": "VERIFIED",
    "workerProfile.availability.isAvailable": true,
  };
  if (category) {
    if (!mongoose.isValidObjectId(category)) return fail(res, "Invalid category id");
    match["workerProfile.category"] = new mongoose.Types.ObjectId(category);
  }

  let pipeline = [];

  if (lat !== undefined && lng !== undefined) {
    pipeline.push({
      $geoNear: {
        near: { type: "Point", coordinates: [Number(lng), Number(lat)] },
        distanceField: "distanceMeters",
        maxDistance: Number(radiusKm) * 1000,
        spherical: true,
        query: match,
      },
    });
  } else {
    pipeline.push({ $match: match });
  }

  pipeline.push({
    $project: {
      name: 1,
      avatarUrl: 1,
      address: 1,
      location: 1,
      workerProfile: 1,
      distanceKm: { $round: [{ $divide: ["$distanceMeters", 1000] }, 2] },
    },
  });

  const workers = await User.aggregate(pipeline);
  return ok(res, { workers });
});

// GET /api/v1/workers/:id  (public profile — no password/private data)
exports.getWorkerById = asyncHandler(async (req, res) => {
  const worker = await User.findOne({
    _id: req.params.id,
    roles: "WORKER",
  }).populate("workerProfile.category", "name slug icon");

  if (!worker) return fail(res, "Worker not found", 404);

  const safe = worker.toSafeJSON();
  return ok(res, {
    worker: {
      _id: safe._id,
      name: safe.name,
      avatarUrl: safe.avatarUrl,
      address: safe.address,
      location: safe.location,
      workerProfile: safe.workerProfile,
    },
  });
});

// PATCH /api/v1/workers/me  (protected WORKER — own profile only, via req.user.id)
exports.updateMyWorkerProfile = asyncHandler(async (req, res) => {
  const { experience, description, isAvailable } = req.body;

  const user = await User.findById(req.user.id);
  if (!user?.workerProfile) return fail(res, "No worker profile found", 404);

  if (experience !== undefined) user.workerProfile.experience = Number(experience);
  if (description !== undefined) user.workerProfile.description = description;
  if (isAvailable !== undefined) user.workerProfile.availability.isAvailable = Boolean(isAvailable);

  await user.save();
  return ok(res, { user: user.toSafeJSON() });
});
