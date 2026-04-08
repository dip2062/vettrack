// models/DailyLog.js
// The core schema representing one day of productivity data

const mongoose = require("mongoose");

const dailyLogSchema = new mongoose.Schema(
  {
    // ── Link to the user ─────────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ── Date (stored as YYYY-MM-DD string for easy querying) ─────────────────
    date: {
      type: String, // e.g. "2025-06-15"
      required: true,
    },

    // ── Study ─────────────────────────────────────────────────────────────────
    morningStudy: { type: Boolean, default: false },
    eveningStudy: { type: Boolean, default: false },
    subjectStudied: { type: String, default: "" }, // free text e.g. "Pharmacology"

    // ── Skill of the Day ──────────────────────────────────────────────────────
    skillOfTheDay: {
      type: String,
      enum: ["Python", "Guitar", "Japanese", "Content", "None"],
      default: "None",
    },
    skillCompleted: { type: Boolean, default: false },

    // ── Micro Progress ────────────────────────────────────────────────────────
    microProgress: {
      japanese: { type: Boolean, default: false },
      python: { type: Boolean, default: false },
      contentIdeaNoted: { type: Boolean, default: false },
    },

    // ── Health ────────────────────────────────────────────────────────────────
    health: {
      sunlight: { type: Boolean, default: false },
      exercise: { type: Boolean, default: false },
    },

    // ── Extras ────────────────────────────────────────────────────────────────
    extras: {
      chess: { type: Boolean, default: false },
      reading: { type: Boolean, default: false },
      drawing: { type: Boolean, default: false },
    },

    // ── Score & Reflection ───────────────────────────────────────────────────
    dailyScore: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },
    notes: { type: String, default: "" },

    // ── Auto-calculated productivity score (0–100) ───────────────────────────
    // Computed server-side before saving; used for analytics
    productivityScore: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// ── Compound index: one log per user per date ─────────────────────────────────
dailyLogSchema.index({ user: 1, date: 1 }, { unique: true });

// ── Pre-save: auto-calculate productivity score ───────────────────────────────
dailyLogSchema.pre("save", function (next) {
  let score = 0;
  const weights = {
    morningStudy: 15,      // 15 pts
    eveningStudy: 15,      // 15 pts
    skillCompleted: 20,    // 20 pts
    microJapanese: 5,      // 5 pts
    microPython: 5,        // 5 pts
    microContent: 5,       // 5 pts
    sunlight: 5,           // 5 pts
    exercise: 10,          // 10 pts
    extras: 5,             // 5 pts (any extra)
    dailyScore: 15,        // up to 15 pts (scaled from 1–5)
  };

  if (this.morningStudy) score += weights.morningStudy;
  if (this.eveningStudy) score += weights.eveningStudy;
  if (this.skillCompleted) score += weights.skillCompleted;
  if (this.microProgress.japanese) score += weights.microJapanese;
  if (this.microProgress.python) score += weights.microPython;
  if (this.microProgress.contentIdeaNoted) score += weights.microContent;
  if (this.health.sunlight) score += weights.sunlight;
  if (this.health.exercise) score += weights.exercise;
  if (this.extras.chess || this.extras.reading || this.extras.drawing) score += weights.extras;
  // Daily score: scale 1–5 → 0–15
  score += Math.round(((this.dailyScore - 1) / 4) * weights.dailyScore);

  this.productivityScore = Math.min(score, 100);
  next();
});

module.exports = mongoose.model("DailyLog", dailyLogSchema);
