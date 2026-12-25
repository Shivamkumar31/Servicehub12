/**
 * Run: npm run seed:categories
 * Seeds the initial set of categories that were previously hardcoded
 * in the old JSON-based backend (Plumbing, Electrician, etc).
 */
require("dotenv").config();
const mongoose = require("mongoose");
const { MONGO_URI } = require("../src/config/env");
const Category = require("../src/models/Category");

const CATEGORIES = [
  { name: "Plumbing", slug: "plumbing", icon: "🔧" },
  { name: "Electrician", slug: "electrician", icon: "💡" },
  { name: "Carpentry", slug: "carpentry", icon: "🪚" },
  { name: "Tutoring", slug: "tutoring", icon: "📚" },
  { name: "Photography", slug: "photography", icon: "📷" },
  { name: "Pet Care", slug: "pet-care", icon: "🐾" },
];

const run = async () => {
  await mongoose.connect(MONGO_URI);
  console.log("Connected. Seeding categories...");

  for (const cat of CATEGORIES) {
    await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
    console.log(`  ✓ ${cat.name}`);
  }

  console.log("Done.");
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
