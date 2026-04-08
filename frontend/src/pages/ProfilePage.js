// src/pages/ProfilePage.js
// Shows user info, export button, streak summary, and logout

import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useLogs } from "../hooks/useLogs";
import "./ProfilePage.css";

const ProfilePage = () => {
  const { user, logout } = useAuth();
  const { getStreaks, exportData } = useLogs();
  const [streaks, setStreaks] = useState(null);

  useEffect(() => {
    getStreaks().then(setStreaks);
  }, []);

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "Recently";

  return (
    <div className="page-wrapper fade-in">
      {/* Avatar + name */}
      <div className="profile-hero card">
        <div className="profile-avatar">
          {user?.name?.charAt(0).toUpperCase() || "?"}
        </div>
        <h2 className="profile-name">{user?.name}</h2>
        <p className="profile-email">{user?.email}</p>
        <p className="profile-since">Member since {memberSince}</p>
      </div>

      {/* Quick stats */}
      {streaks && (
        <div className="profile-stats card">
          <h3 className="section-title">Your Progress</h3>
          <div className="profile-stats-grid">
            <div className="pstat">
              <span className="pstat-val">{streaks.currentStreak}</span>
              <span className="pstat-lbl">🔥 Streak</span>
            </div>
            <div className="pstat">
              <span className="pstat-val">{streaks.longestStreak}</span>
              <span className="pstat-lbl">🏆 Best</span>
            </div>
            <div className="pstat">
              <span className="pstat-val">{streaks.totalStudyDays}</span>
              <span className="pstat-lbl">📚 Days</span>
            </div>
            <div className="pstat">
              <span className="pstat-val">{streaks.totalSkillsCompleted}</span>
              <span className="pstat-lbl">🎯 Skills</span>
            </div>
          </div>
        </div>
      )}

      {/* Data & Actions */}
      <div className="card profile-actions">
        <h3 className="section-title">Data & Settings</h3>

        <button className="action-row" onClick={exportData}>
          <span className="action-icon">📦</span>
          <div className="action-text">
            <span className="action-title">Export My Data</span>
            <span className="action-desc">Download all logs as JSON (AI-ready)</span>
          </div>
          <span className="action-arrow">›</span>
        </button>

        <div className="action-row info-row">
          <span className="action-icon">🤖</span>
          <div className="action-text">
            <span className="action-title">AI Analysis</span>
            <span className="action-desc">Coming soon — habit prediction & insights</span>
          </div>
          <span className="badge badge-amber">Soon</span>
        </div>

        <div className="action-row info-row">
          <span className="action-icon">📊</span>
          <div className="action-text">
            <span className="action-title">Monthly Report</span>
            <span className="action-desc">PDF summary of your progress</span>
          </div>
          <span className="badge badge-amber">Soon</span>
        </div>
      </div>

      {/* Logout */}
      <button className="btn btn-ghost logout-btn" onClick={logout}>
        Sign Out
      </button>

      <p className="profile-footer">VetTrack v1.0 · Made with 🐾 for vet students</p>
    </div>
  );
};

export default ProfilePage;
