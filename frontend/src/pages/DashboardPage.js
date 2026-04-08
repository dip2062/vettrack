// src/pages/DashboardPage.js
// Weekly summary dashboard with charts, habit rates, streaks

import React, { useEffect, useState } from "react";
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { useLogs } from "../hooks/useLogs";
import "./DashboardPage.css";

// ── Stat tile ─────────────────────────────────────────────────────────────────
const StatTile = ({ value, label, accent, emoji }) => (
  <div className="stat-tile card">
    <div className="stat-emoji">{emoji}</div>
    <div className="stat-value" style={{ color: accent }}>{value}</div>
    <div className="stat-label">{label}</div>
  </div>
);

// ── Habit bar (progress bar style) ───────────────────────────────────────────
const HabitBar = ({ label, percent, missed }) => (
  <div className="habit-bar-row">
    <div className="habit-bar-meta">
      <span className="habit-bar-label">{label}</span>
      <span className={`habit-bar-pct ${missed ? "missed" : ""}`}>{percent}%</span>
    </div>
    <div className="habit-bar-track">
      <div
        className="habit-bar-fill"
        style={{
          width: `${percent}%`,
          background: missed
            ? "var(--accent-red)"
            : percent >= 80
            ? "var(--accent-green)"
            : "var(--accent-amber)",
        }}
      />
    </div>
  </div>
);

// ── Custom recharts tooltip ───────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="tooltip-label">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

// ── Skill color map ───────────────────────────────────────────────────────────
const SKILL_COLORS = {
  Python: "#60a5fa",
  Guitar: "#f472b6",
  Japanese: "#fb923c",
  Content: "#a78bfa",
};

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [streaks, setStreaks] = useState(null);
  const { loading, getWeeklyStats, getStreaks, exportData } = useLogs();

  useEffect(() => {
    getWeeklyStats().then(setStats);
    getStreaks().then(setStreaks);
  }, []);

  if (loading && !stats) {
    return (
      <div className="page-wrapper loading-center">
        <div className="spinner" style={{ width: 36, height: 36 }} />
      </div>
    );
  }

  if (!stats) return null;

  const habitLabels = {
    morningStudy: "Morning Study",
    eveningStudy: "Evening Study",
    exercise: "Exercise",
    sunlight: "Sunlight",
    skillCompleted: "Skill Done",
  };

  const skillData = Object.entries(stats.skillFrequency)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  return (
    <div className="page-wrapper fade-in">
      <div className="dashboard-header">
        <div>
          <h2 className="dashboard-title">This Week</h2>
          <p className="dashboard-sub">{stats.period.startDate} → {stats.period.endDate}</p>
        </div>
        <button className="btn btn-ghost export-btn" onClick={exportData}>
          ⬇ Export
        </button>
      </div>

      {/* ── Top stats grid ── */}
      <div className="stats-grid">
        <StatTile
          emoji="🔥"
          value={streaks?.currentStreak ?? "–"}
          label="Day Streak"
          accent="var(--accent-amber)"
        />
        <StatTile
          emoji="📚"
          value={stats.studyDays}
          label="Study Days"
          accent="var(--accent-blue)"
        />
        <StatTile
          emoji="⭐"
          value={stats.avgScore}
          label="Avg Score"
          accent="var(--accent-green)"
        />
        <StatTile
          emoji="⚡"
          value={`${stats.avgProductivity}%`}
          label="Productivity"
          accent="var(--accent-purple)"
        />
      </div>

      {/* ── Daily productivity chart ── */}
      {stats.dailyChart.length > 0 && (
        <div className="card chart-card">
          <h3 className="chart-title">Daily Productivity Score</h3>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={stats.dailyChart} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="date"
                tickFormatter={(d) => d.slice(5)}
                tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="productivityScore"
                name="Score"
                stroke="var(--accent-green)"
                strokeWidth={2}
                dot={{ fill: "var(--accent-green)", r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Skill frequency chart ── */}
      {skillData.length > 0 && (
        <div className="card chart-card">
          <h3 className="chart-title">Skills Completed</h3>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={skillData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="Times" radius={[4, 4, 0, 0]}>
                {skillData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={SKILL_COLORS[entry.name] || "var(--accent-blue)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Habit completion rates ── */}
      <div className="card">
        <h3 className="chart-title">Habit Completion (7-day)</h3>
        <div className="habit-bars">
          {Object.entries(stats.habitRates).map(([key, pct]) => (
            <HabitBar
              key={key}
              label={habitLabels[key]}
              percent={pct}
              missed={stats.missedHabits.includes(key)}
            />
          ))}
        </div>
      </div>

      {/* ── Smart suggestion ── */}
      {stats.suggestion && (
        <div className="suggestion-card card">
          <h3 className="chart-title">💡 Suggestion</h3>
          <p className="suggestion-text">{stats.suggestion}</p>
        </div>
      )}

      {/* ── Long-term totals ── */}
      {streaks && (
        <div className="card totals-card">
          <h3 className="chart-title">All-Time Progress</h3>
          <div className="totals-grid">
            <div className="total-item">
              <span className="total-value">{streaks.totalStudyDays}</span>
              <span className="total-label">Study Days</span>
            </div>
            <div className="total-item">
              <span className="total-value">{streaks.totalSkillsCompleted}</span>
              <span className="total-label">Skills Done</span>
            </div>
            <div className="total-item">
              <span className="total-value">{streaks.longestStreak}</span>
              <span className="total-label">Best Streak</span>
            </div>
            <div className="total-item">
              <span className="total-value">{streaks.totalLogs}</span>
              <span className="total-label">Total Logs</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
