const mongoose = require("mongoose");

/**
 * One account can be a CUSTOMER and/or a WORKER.
 * roles: ["USER"] by default. "Become a worker" flow adds "WORKER"
 * and fills workerProfile. Admins are seeded manually / promoted by another admin.
 */
const locationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: {
      type: [Number], // [lng, lat]
      default: [0, 0],
    },
  },
  { _id: false }
);

const workerProfileSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    experience: { type: Number, default: 0 }, // years
    description: { type: String, default: "" },
    photoUrl: { type: String, default: null },
    photoPublicId: { type: String, default: null },
    verification: {
      status: {
        type: String,
        enum: ["PENDING", "VERIFIED", "REJECTED", "SUSPENDED"],
        default: "PENDING",
      },
      note: { type: String, default: "" },
      verifiedAt: { type: Date, default: null },
    },
    availability: {
      isAvailable: { type: Boolean, default: true },
    },
    rating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    totalJobs: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true, // allows multiple docs without email (phone-only OTP users)
    },
    phone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    passwordHash: { type: String, select: false },
    googleId: { type: String, default: null },
    avatarUrl: { type: String, default: null },

    roles: {
      type: [String],
      enum: ["USER", "WORKER", "ADMIN"],
      default: ["USER"],
    },

    address: { type: String, default: "" },
    location: { type: locationSchema, default: () => ({}) },

    workerProfile: { type: workerProfileSchema, default: null },

    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ location: "2dsphere" });
userSchema.index({ "workerProfile.category": 1 });

// Never leak sensitive fields even if a doc slips through with password selected
userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
