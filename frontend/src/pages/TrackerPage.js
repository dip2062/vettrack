// src/pages/TrackerPage.js
// The daily log form — designed for <2 min input

import React, { useState, useEffect } from "react";
import { useLogs } from "../hooks/useLogs";
import "./TrackerPage.css";

// ── Toggle row sub-component ──────────────────────────────────────────────────
const Toggle = ({ label, emoji, checked, onChange }) => (
  <div className="toggle-row">
    <span className="toggle-label">
      <span>{emoji}</span> {label}
    </span>
    <label className="toggle-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-slider" />
    </label>
  </div>
);

// ── Section wrapper ───────────────────────────────────────────────────────────
const Section = ({ title, children }) => (
  <div className="tracker-section card">
    <h3 className="section-title">{title}</h3>
    {children}
  </div>
);

const SKILLS = ["None", "Python", "Guitar", "Japanese", "Content"];

const DEFAULT_FORM = {
  morningStudy: false,
  eveningStudy: false,
  subjectStudied: "",
  skillOfTheDay: "None",
  skillCompleted: false,
  microProgress: { japanese: false, python: false, contentIdeaNoted: false },
  health: { sunlight: false, exercise: false },
  extras: { chess: false, reading: false, drawing: false },
  dailyScore: 3,
  notes: "",
};

const TrackerPage = () => {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saved, setSaved] = useState(false);
  const [alreadyLogged, setAlreadyLogged] = useState(false);
  const { loading, error, saveLog, getTodayLog } = useLogs();

  // Load today's existing log if present
  useEffect(() => {
    getTodayLog().then((data) => {
      if (data && !data.isEmpty) {
        setAlreadyLogged(true);
        // Populate form with existing data (exclude meta fields)
        const { _id, user, date, __v, createdAt, updatedAt, productivityScore, isEmpty, ...rest } = data;
        setForm({ ...DEFAULT_FORM, ...rest });
      }
    });
  }, []);

  // Generic field setter helpers
  const set = (field) => (val) => setForm((f) => ({ ...f, [field]: val }));
  const setNested = (parent, field) => (val) =>
    setForm((f) => ({ ...f, [parent]: { ...f[parent], [field]: val } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await saveLog(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (_) {
      // error handled in hook
    }
  };

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });

  return (
    <div className="page-wrapper fade-in">
      <div className="tracker-header">
        <div>
          <h2 className="tracker-date">{today}</h2>
          <p className="tracker-subtitle">
            {alreadyLogged ? "✏️ Updating today's log" : "📝 How was your day?"}
          </p>
        </div>
        {form.dailyScore > 0 && (
          <div className="tracker-score-preview">
            <span className="score-preview-num">{form.dailyScore}</span>
            <span className="score-preview-label">/5</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="tracker-form">

        {/* ── Study ── */}
        <Section title="📚 Study">
          <Toggle label="Morning study session" emoji="🌅" checked={form.morningStudy} onChange={set("morningStudy")} />
          <Toggle label="Evening study session" emoji="🌙" checked={form.eveningStudy} onChange={set("eveningStudy")} />
          <div className="form-group" style={{ marginTop: "0.75rem" }}>
            <label className="field-label">Subject studied today</label>
            <input
              type="text"
              placeholder="e.g. Pharmacology, Anatomy..."
              value={form.subjectStudied}
              onChange={(e) => set("subjectStudied")(e.target.value)}
            />
          </div>
        </Section>

        {/* ── Skill of the Day ── */}
        <Section title="🎯 Skill of the Day">
          <div className="skill-selector">
            {SKILLS.map((skill) => (
              <button
                key={skill}
                type="button"
                className={`skill-chip ${form.skillOfTheDay === skill ? "active" : ""}`}
                onClick={() => set("skillOfTheDay")(skill)}
              >
                {skill === "None" ? "–" : skill}
              </button>
            ))}
          </div>
          {form.skillOfTheDay !== "None" && (
            <Toggle
              label={`Completed ${form.skillOfTheDay} session`}
              emoji="✅"
              checked={form.skillCompleted}
              onChange={set("skillCompleted")}
            />
          )}
        </Section>

        {/* ── Micro Progress ── */}
        <Section title="⚡ Micro Progress">
          <Toggle label="Japanese (any practice)" emoji="🇯🇵" checked={form.microProgress.japanese} onChange={setNested("microProgress", "japanese")} />
          <Toggle label="Python (any coding)" emoji="🐍" checked={form.microProgress.python} onChange={setNested("microProgress", "python")} />
          <Toggle label="Content idea noted" emoji="💡" checked={form.microProgress.contentIdeaNoted} onChange={setNested("microProgress", "contentIdeaNoted")} />
        </Section>

        {/* ── Health ── */}
        <Section title="💪 Health">
          <Toggle label="Got sunlight today" emoji="☀️" checked={form.health.sunlight} onChange={setNested("health", "sunlight")} />
          <Toggle label="Exercised" emoji="🏃" checked={form.health.exercise} onChange={setNested("health", "exercise")} />
        </Section>

        {/* ── Extras ── */}
        <Section title="🎲 Extras">
          <Toggle label="Chess" emoji="♟️" checked={form.extras.chess} onChange={setNested("extras", "chess")} />
          <Toggle label="Reading" emoji="📖" checked={form.extras.reading} onChange={setNested("extras", "reading")} />
          <Toggle label="Drawing" emoji="✏️" checked={form.extras.drawing} onChange={setNested("extras", "drawing")} />
        </Section>

        {/* ── Daily Score ── */}
        <Section title="⭐ Daily Score">
          <div className="score-selector">
            <div className="score-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`score-star ${form.dailyScore >= star ? "active" : ""}`}
                  onClick={() => set("dailyScore")(star)}
                  role="button"
                >
                  ⭐
                </span>
              ))}
            </div>
            <span className="score-desc">
              {["", "Rough day", "Below average", "Average", "Good day!", "Excellent! 🔥"][form.dailyScore]}
            </span>
          </div>
        </Section>

        {/* ── Notes ── */}
        <Section title="📝 Notes & Reflection">
          <textarea
            placeholder="What went well? What would you improve tomorrow?"
            value={form.notes}
            onChange={(e) => set("notes")(e.target.value)}
            rows={3}
            style={{ resize: "vertical" }}
          />
        </Section>

        {/* ── Submit ── */}
        {error && <div className="error-msg">{error}</div>}

        <button type="submit" className="btn btn-primary tracker-submit" disabled={loading}>
          {loading ? <span className="spinner" /> : saved ? "✅ Saved!" : "Save Today's Log"}
        </button>
      </form>
    </div>
  );
};

export default TrackerPage;
