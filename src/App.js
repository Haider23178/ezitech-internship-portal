import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { supabase } from "./supabaseClient";
import ApplicationForm from "./ApplicationForm";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import "./App.css";

function App() {
const [user, setUser] = useState(null);

useEffect(() => {
// Check currently logged-in user
supabase.auth.getUser().then(({ data: { user } }) => {
setUser(user);
});

// Listen for login and logout changes
const {
  data: { subscription },
} = supabase.auth.onAuthStateChange((_event, session) => {
  setUser(session?.user || null);
});

return () => subscription.unsubscribe();

}, []);

const handleLogout = async () => {
const { error } = await supabase.auth.signOut();

if (error) {
  alert(error.message);
} else {
  alert("Logged out successfully!");
}

};

const testConnection = async () => {
const { data, error } = await supabase
.from("applicants")
.select("*");

if (error) {
  console.log("Supabase Error:", error.message);
} else {
  console.log("Supabase Connected Successfully!", data);
}

};

return (
<BrowserRouter>
<div className="App">
<nav className="navbar">
<h2>Internship Portal</h2>

      <div>
        <Link to="/">Home</Link>
        <Link to="/apply">Apply Now</Link>
        <Link to="/login">Login</Link>
        <Link to="/dashboard">Dashboard</Link>

        {user && (
          <button onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>
    </nav>

    <Routes>
      <Route
        path="/"
        element={
          <>
            <section className="hero">
              <h1>Start Your Career With Us</h1>

              <p>
                Explore internship opportunities, apply online,
                and track your application status.
              </p>

              <div className="hero-buttons">
                <Link to="/apply">
                  <button>Apply for Internship</button>
                </Link>

                <button onClick={testConnection}>
                  Test Supabase Connection
                </button>
              </div>
            </section>

            <section className="features">
              <h2>Why Join Our Internship Program?</h2>

              <div className="feature-container">
                <div className="feature-card">
                  <h3>Easy Application</h3>
                  <p>Submit your internship application online.</p>
                </div>

                <div className="feature-card">
                  <h3>Track Progress</h3>
                  <p>Check your application status anytime.</p>
                </div>

                <div className="feature-card">
                  <h3>Career Growth</h3>
                  <p>Develop your skills and gain experience.</p>
                </div>
              </div>
            </section>
          </>
        }
      />

      <Route path="/apply" element={<ApplicationForm />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/admin-login" element={<AdminLogin />} />
      <Route path="/admin-dashboard" element={<AdminDashboard />} />
    </Routes>

    <footer>
      <p>© 2026 Internship Application System</p>
    </footer>
  </div>
</BrowserRouter>

);
}

export default App;