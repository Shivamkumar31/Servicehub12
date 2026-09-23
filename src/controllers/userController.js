const User = require("../models/User");
const { ok, fail } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");

// GET /api/v1/users/me
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  return ok(res, { user: user.toSafeJSON() });
});

// PATCH /api/v1/users/me  { name, address }
exports.updateMe = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;
  const update = {};
  if (name) update.name = name;
  if (phone !== undefined) update["customerProfile.phone"] = phone;
  if (address !== undefined) update["customerProfile.address"] = address;

  const user = await User.findByIdAndUpdate(req.user.id, update, { new: true });
  return ok(res, { user: user.toSafeJSON() });
});

// PATCH /api/v1/users/me/location  { lat, lng, address? }
// Single source of truth for "where am I" — booking defaults to this instead
// of asking the user to type location again every time.
exports.updateMyLocation = asyncHandler(async (req, res) => {
  const { lat, lng, address } = req.body;
  if (lat === undefined || lng === undefined) {
    return fail(res, "lat and lng are required");
  }

  const update = {
    "customerProfile.location": {
      type: "Point",
      coordinates: [Number(lng), Number(lat)],
    },
  };
  if (address) update["customerProfile.address"] = address;

  const user = await User.findByIdAndUpdate(req.user.id, update, { new: true });
  return ok(res, { user: user.toSafeJSON() });
});
