// src/context/AuthContext.js
// Provides global authentication state throughout the app

import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../utils/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // Check stored token on mount

  // On app load: check if a token exists in localStorage
  useEffect(() => {
    const token = localStorage.getItem("vettrack_token");
    if (token) {
      // Verify token is still valid
      api
        .get("/api/auth/me")
        .then((res) => setUser(res.data))
        .catch(() => localStorage.removeItem("vettrack_token"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post("/api/auth/login", { email, password });
    localStorage.setItem("vettrack_token", res.data.token);
    setUser(res.data);
    return res.data;
  };

  const register = async (name, email, password) => {
    const res = await api.post("/api/auth/register", { name, email, password });
    localStorage.setItem("vettrack_token", res.data.token);
    setUser(res.data);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("vettrack_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for easy access
export const useAuth = () => useContext(AuthContext);
