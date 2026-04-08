// src/components/layout/BottomNav.js
// Mobile-first bottom navigation bar

import React from "react";
import { NavLink } from "react-router-dom";
import "./BottomNav.css";

const NAV_ITEMS = [
  { to: "/",          label: "Track",    icon: "✏️" },
  { to: "/dashboard", label: "Stats",    icon: "📊" },
  { to: "/profile",   label: "Profile",  icon: "👤" },
];

const BottomNav = () => (
  <nav className="bottom-nav">
    {NAV_ITEMS.map(({ to, label, icon }) => (
      <NavLink
        key={to}
        to={to}
        end={to === "/"}
        className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
      >
        <span className="nav-icon">{icon}</span>
        <span className="nav-label">{label}</span>
      </NavLink>
    ))}
  </nav>
);

export default BottomNav;
