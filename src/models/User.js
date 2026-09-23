const mongoose = require("mongoose");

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
    passwordHash: { type: String, select: false },
    googleId: { type: String, default: null },
    avatarUrl: { type: String, default: null },

    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },

    customerProfile: {
      phone: { type: String, trim: true },
      address: { type: String, default: "" },
      location: { type: locationSchema, default: () => ({}) },
    },

    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ "customerProfile.location": "2dsphere" });

// Never leak sensitive fields even if a doc slips through with password selected
userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
