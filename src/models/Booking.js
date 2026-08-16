const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
  },
  { _id: false }
);

// Explicit allowed status transitions -> state machine, not free-text
const STATUSES = [
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const bookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },

    serviceDate: { type: String, required: true }, // "YYYY-MM-DD"
    serviceTime: { type: String, required: true }, // "HH:mm"

    serviceAddress: { type: String, required: true },
    serviceLocation: { type: locationSchema, required: true },

    notes: { type: String, default: "" },

    status: { type: String, enum: STATUSES, default: "PENDING" },
    cancellationReason: { type: String, default: "" },
  },
  { timestamps: true }
);

bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ workerId: 1, createdAt: -1 });
bookingSchema.index({ serviceLocation: "2dsphere" });

bookingSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Booking", bookingSchema);
