import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

function Dashboard() {
const [applicant, setApplicant] = useState(null);
const [statusLogs, setStatusLogs] = useState([]);
const [showEditModal, setShowEditModal] = useState(false);
const [saving, setSaving] = useState(false);
const [loading, setLoading] = useState(true);
const [isAuthenticated, setIsAuthenticated] = useState(null);
const [message, setMessage] = useState("");

const [editForm, setEditForm] = useState({
full_name: "",
phone: "",
university: "",
degree: "",
});

useEffect(() => {
fetchApplicant();
}, []);

const fetchApplicant = async () => {
setLoading(true);
setMessage("");

try {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
  setIsAuthenticated(false);
  setMessage("Please login first.");
  return;
}

setIsAuthenticated(true);

  const { data, error } = await supabase
    .from("applicants")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    setMessage(error.message);
    return;
  }

  if (!data) {
    setApplicant(null);
    return;
  }

  setApplicant(data);

  setEditForm({
    full_name: data.full_name || "",
    phone: data.phone || "",
    university: data.university || "",
    degree: data.degree || "",
  });

  const { data: logs, error: logsError } = await supabase
    .from("status_logs")
    .select("*")
    .eq("applicant_id", data.id)
    .order("changed_at", { ascending: true });

  if (logsError) {
    setMessage(logsError.message);
  } else {
    setStatusLogs(logs || []);
  }
} catch (error) {
  setMessage(error.message);
} finally {
  setLoading(false);
}

};

const handleEditChange = (e) => {
const { name, value } = e.target;

setEditForm((prev) => ({
  ...prev,
  [name]: value,
}));

};

const handleSaveChanges = async (e) => {
e.preventDefault();

if (!editForm.full_name.trim()) {
  setMessage("Name cannot be empty.");
  return;
}

setSaving(true);
setMessage("");

try {
  const { data, error } = await supabase
    .from("applicants")
    .update({
      full_name: editForm.full_name,
      phone: editForm.phone,
      university: editForm.university,
      degree: editForm.degree,
    })
    .eq("id", applicant.id)
    .select()
    .single();

  if (error) {
    setMessage(error.message);
    return;
  }

  setApplicant(data);
  setShowEditModal(false);
  setMessage("Profile updated successfully!");
} catch (error) {
  setMessage(error.message);
} finally {
  setSaving(false);
}

};
if (isAuthenticated === false) {
return <Navigate to="/login" replace/>;
}
if (loading) {
return <p>Loading dashboard...</p>;
}

if (!applicant) {
return <p>{message || "No application record found for your account."}</p>;
}

return (
<div className="applicant-dashboard">
<h2>Applicant Dashboard</h2>

  {message && <p>{message}</p>}

  <button onClick={() => setShowEditModal(true)}>
    Edit Profile
  </button>

  <div className="applicant-details">
    <p>
      <strong>Name:</strong> {applicant.full_name}
    </p>

    <p>
      <strong>Email:</strong> {applicant.email}
    </p>

    <p>
      <strong>Phone:</strong> {applicant.phone}
    </p>

    <p>
      <strong>University:</strong> {applicant.university}
    </p>

    <p>
      <strong>Degree:</strong> {applicant.degree}
    </p>

    <p>
      <strong>Status:</strong>{" "}
      <span
        className={`status-badge ${
          applicant.application_status?.toLowerCase()
        }`}
      >
        {applicant.application_status}
      </span>
    </p>
  </div>

  <section className="status-timeline">
    <h3>Application Status Timeline</h3>

    {statusLogs.length === 0 ? (
      <p>No status history available yet.</p>
    ) : (
      <ul>
        {statusLogs.map((log) => (
          <li key={log.id}>
            <strong>{log.new_status}</strong>

            <p>
              {log.previous_status
                ? `Previous status: ${log.previous_status}` 
                : "Initial application status"}
            </p>

            <small>
              {new Date(log.changed_at).toLocaleString()}
            </small>
          </li>
        ))}
      </ul>
    )}
  </section>

  {showEditModal && (
    <div className="edit-modal">
      <div className="edit-modal-content">
        <h3>Edit Applicant Profile</h3>

        <form onSubmit={handleSaveChanges}>
          <label>Full Name</label>
          <input
            type="text"
            name="full_name"
            value={editForm.full_name}
            onChange={handleEditChange}
            required
          />

          <label>Phone</label>
          <input
            type="text"
            name="phone"
            value={editForm.phone}
            onChange={handleEditChange}
          />

          <label>University</label>
          <input
            type="text"
            name="university"
            value={editForm.university}
            onChange={handleEditChange}
          />

          <label>Degree</label>
          <input
            type="text"
            name="degree"
            value={editForm.degree}
            onChange={handleEditChange}
          />

          <br /><br />

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>

          <button
            type="button"
            onClick={() => setShowEditModal(false)}
            disabled={saving}
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  )}
</div>

);
}

export default Dashboard;