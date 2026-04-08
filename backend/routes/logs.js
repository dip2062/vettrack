// routes/logs.js
// All routes are protected (require JWT)
//
// POST   /api/logs           → Create or update today's log (upsert)
// GET    /api/logs           → Get all logs for current user
// GET    /api/logs/today     → Get today's log
// GET    /api/logs/:date     → Get a specific date's log (YYYY-MM-DD)
// GET    /api/logs/range     → Get logs within a date range (?start=&end=
// GET    /api/logs/stats/weekly  → Weekly summary stats
// GET    /api/logs/stats/streaks → Current study streak
// GET    /api/logs/export/json   → Export all data as JSON (for AI/CSV use)

const express = require("express");
const router = express.Router();
const DailyLog = require("../models/DailyLog");
const { protect } = require("../middleware/auth");

// All routes below are protected
router.use(protect);

// ── POST /api/logs ─────────────────────────────────────────────────────────────
// Creates or updates the log for a given date (default: today)
router.post("/", async (req, res) => {
  try {
    const date = req.body.date || new Date().toISOString().split("T")[0];

    // Upsert: update if exists, create if not
    const log = await DailyLog.findOneAndUpdate(
      { user: req.user._id, date },
      { ...req.body, user: req.user._id, date },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(200).json(log);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── GET /api/logs/today ────────────────────────────────────────────────────────
router.get("/today", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const log = await DailyLog.findOne({ user: req.user._id, date: today });
    // Return empty template if no log found yet
    res.json(log || { date: today, isEmpty: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── GET /api/logs/stats/weekly ─────────────────────────────────────────────────
// Returns aggregated stats for the last 7 days
router.get("/stats/weekly", async (req, res) => {
  try {
    const endDate = new Date().toISOString().split("T")[0];
    const startDate = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];

    const logs = await DailyLog.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });

    // Aggregate stats
    const totalDays = logs.length;
    const studyDays = logs.filter((l) => l.morningStudy || l.eveningStudy).length;
    const avgScore =
      totalDays > 0
        ? (logs.reduce((sum, l) => sum + l.dailyScore, 0) / totalDays).toFixed(1)
        : 0;
    const avgProductivity =
      totalDays > 0
        ? Math.round(logs.reduce((sum, l) => sum + l.productivityScore, 0) / totalDays)
        : 0;

    // Skill frequency count
    const skillFrequency = { Python: 0, Guitar: 0, Japanese: 0, Content: 0 };
    logs.forEach((l) => {
      if (l.skillCompleted && skillFrequency[l.skillOfTheDay] !== undefined) {
        skillFrequency[l.skillOfTheDay]++;
      }
    });

    // Habit completion rates
    const habitRates = {
      morningStudy: 0,
      eveningStudy: 0,
      exercise: 0,
      sunlight: 0,
      skillCompleted: 0,
    };
    if (totalDays > 0) {
      habitRates.morningStudy = Math.round(
        (logs.filter((l) => l.morningStudy).length / totalDays) * 100
      );
      habitRates.eveningStudy = Math.round(
        (logs.filter((l) => l.eveningStudy).length / totalDays) * 100
      );
      habitRates.exercise = Math.round(
        (logs.filter((l) => l.health.exercise).length / totalDays) * 100
      );
      habitRates.sunlight = Math.round(
        (logs.filter((l) => l.health.sunlight).length / totalDays) * 100
      );
      habitRates.skillCompleted = Math.round(
        (logs.filter((l) => l.skillCompleted).length / totalDays) * 100
      );
    }

    // Missed habits (below 50% completion)
    const missedHabits = Object.entries(habitRates)
      .filter(([, rate]) => rate < 50)
      .map(([habit]) => habit);

    // Daily scores for chart
    const dailyChart = logs.map((l) => ({
      date: l.date,
      score: l.dailyScore,
      productivityScore: l.productivityScore,
    }));

    res.json({
      period: { startDate, endDate },
      totalDays,
      studyDays,
      avgScore,
      avgProductivity,
      skillFrequency,
      habitRates,
      missedHabits,
      dailyChart,
      // Smart suggestion based on weakest habit
      suggestion: generateSuggestion(missedHabits, habitRates),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── GET /api/logs/stats/streaks ────────────────────────────────────────────────
router.get("/stats/streaks", async (req, res) => {
  try {
    // Get all logs sorted descending
    const allLogs = await DailyLog.find({ user: req.user._id }).sort({ date: -1 });

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let prevDate = null;

    // Build a set of study dates (days where at least one study session happened)
    const studyDates = new Set(
      allLogs
        .filter((l) => l.morningStudy || l.eveningStudy)
        .map((l) => l.date)
    );

    // Sort dates ascending for streak calculation
    const sortedDates = Array.from(studyDates).sort();

    sortedDates.forEach((dateStr) => {
      const date = new Date(dateStr);
      if (!prevDate) {
        tempStreak = 1;
      } else {
        const diff = (date - prevDate) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak);
      prevDate = date;
    });

    // Current streak: count backwards from today
    const today = new Date().toISOString().split("T")[0];
    let checkDate = new Date(today);
    while (studyDates.has(checkDate.toISOString().split("T")[0])) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    res.json({
      currentStreak,
      longestStreak,
      totalStudyDays: studyDates.size,
      totalSkillsCompleted: allLogs.filter((l) => l.skillCompleted).length,
      totalLogs: allLogs.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── GET /api/logs/export/json ──────────────────────────────────────────────────
// Full data export for AI analysis / CSV conversion
router.get("/export/json", async (req, res) => {
  try {
    const logs = await DailyLog.find({ user: req.user._id }).sort({ date: 1 }).lean();
    res.json({
      exportedAt: new Date().toISOString(),
      user: req.user.email,
      totalLogs: logs.length,
      logs,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── GET /api/logs/:date ────────────────────────────────────────────────────────
router.get("/:date", async (req, res) => {
  try {
    const log = await DailyLog.findOne({
      user: req.user._id,
      date: req.params.date,
    });
    if (!log) {
      return res.json({ date: req.params.date, isEmpty: true });
    }
    res.json(log);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── GET /api/logs ──────────────────────────────────────────────────────────────
// Returns recent logs (limit 30 by default)
router.get("/", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 30;
    const logs = await DailyLog.find({ user: req.user._id })
      .sort({ date: -1 })
      .limit(limit);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ── Helper: Smart suggestion generator ────────────────────────────────────────
function generateSuggestion(missedHabits, habitRates) {
  if (missedHabits.length === 0) {
    return "🔥 Excellent week! You're crushing all your habits. Keep the streak alive!";
  }

  const suggestions = {
    morningStudy:
      "📚 Morning study sessions are low this week. Try setting a 7am alarm and studying for just 30 min before breakfast.",
    eveningStudy:
      "🌙 Evening study is being skipped. Try reviewing your notes right after dinner for 20 minutes.",
    exercise:
      "🏃 Exercise is below target. Even a 15-minute walk between vet classes counts — start small!",
    sunlight:
      "☀️ You're not getting enough sunlight. Step outside during your lunch break every day.",
    skillCompleted:
      "🎯 Skill completion is low. Focus on one skill per day and schedule a dedicated 25-min block for it.",
  };

  // Return suggestion for the worst habit
  const worstHabit = missedHabits.sort(
    (a, b) => habitRates[a] - habitRates[b]
  )[0];
  return suggestions[worstHabit] || "Keep going — consistency is key!";
}

module.exports = router;
