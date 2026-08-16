/**
 * Run: npm run make:admin -- <email>
 * Promotes an existing user to ADMIN via Mongoose (so the role string is
 * always spelled correctly, unlike editing it by hand in Atlas).
 */
require("dotenv").config();
const mongoose = require("mongoose");
const { MONGO_URI } = require("../src/config/env");
const User = require("../src/models/User");

const email = process.argv[2];

const run = async () => {
  if (!email) {
    console.error("Usage: node scripts/makeAdmin.js <email>");
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  console.log("Connected.");

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    console.error(`❌ No user found with email: ${email}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  if (user.roles.includes("ADMIN")) {
    console.log(`ℹ️  ${email} is already ADMIN. No change made.`);
  } else {
    user.roles = Array.from(new Set([...user.roles, "ADMIN"]));
    await user.save();
    console.log(`✅ ${email} is now ADMIN. Roles: ${user.roles.join(", ")}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});