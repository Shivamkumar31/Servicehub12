const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { _id: false }
);

const workerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    serviceCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    experienceYears: { type: Number, min: 0, default: 0 },
    description: { type: String, default: "", trim: true },
    photoUrl: { type: String, default: null },
    address: { type: String, required: true, trim: true },
    location: { type: locationSchema, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
    },
    isAvailable: { type: Boolean, default: false },
    rating: { type: Number, min: 0, default: 0 },
    jobsCompleted: { type: Number, min: 0, default: 0 },
    rejectionNote: { type: String, default: "" },
  },
  { timestamps: true }
);

workerProfileSchema.index({ serviceCategory: 1, status: 1, isAvailable: 1 });

module.exports = mongoose.model("WorkerProfile", workerProfileSchema);
