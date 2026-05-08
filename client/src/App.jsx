import { useState, useEffect } from "react";
import "./index.css";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";
import Navbar from "./components/Navbar";
import { Analytics } from "@vercel/analytics/react";

function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [activeTab, setActiveTab] = useState("analyze");

  // On load, check if the user was already logged in and restore their session
  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      setPage("dashboard");
    }
  }, []);

  function handleAuthSuccess(userData, authToken) {
    setUser(userData);
    setToken(authToken);
    setPage("dashboard");
    localStorage.setItem("token", authToken);
    localStorage.setItem("user", JSON.stringify(userData));
  }

  function handleLogout() {
    setUser(null);
    setToken(null);
    setPage("login");
    setActiveTab("analyze");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  return (
    <div className="app">
      {user && (
        <Navbar
          user={user}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onLogout={handleLogout}
        />
      )}

      {page === "login" && (
        <Login
          onSuccess={handleAuthSuccess}
          onSwitchToRegister={() => setPage("register")}
        />
      )}

      {page === "register" && (
        <Register
          onSuccess={handleAuthSuccess}
          onSwitchToLogin={() => setPage("login")}
        />
      )}

      {page === "dashboard" && token && (
        <Dashboard token={token} user={user} activeTab={activeTab} />
      )}

      {(page === "login" || page === "register" || page === "dashboard") && (
        <div className="footer">
          Copyright © 2026 CV Insight, Inc. All rights reserved.
        </div>
      )}
      <Analytics />
    </div>
  );
}

export default App;
