import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { sendStatusEmail } from "../emailService";

function AdminDashboard() {
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [isAdmin, setIsAdmin] = useState(null);

  const [statusFilter, setStatusFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const navigate = useNavigate();

  // Fetch all applications
  const fetchApplicants = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("applicants")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true });

    if (error) {
      setMessage(error.message);
    } else {
      setApplicants(data || []);
    }

    setLoading(false);
  }, []);

  // Verify admin access
  useEffect(() => {
    const verifyAdmin = async () => {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        navigate("/admin-login", { replace: true });
        return;
      }

      const role = data.user.app_metadata?.role;

      if (role !== "admin") {
        setIsAdmin(false);
        navigate("/login", { replace: true });
        return;
      }

      setIsAdmin(true);
      await fetchApplicants();
    };

    verifyAdmin();
  }, [navigate, fetchApplicants]);

  // Filter applications
  const filteredApplicants = applicants.filter((applicant) => {
    const matchesStatus =
      statusFilter === "All" ||
      applicant.application_status === statusFilter;

    const appliedDate = new Date(applicant.created_at)
      .toISOString()
      .split("T")[0];

    const matchesStartDate =
      !startDate || appliedDate >= startDate;

    const matchesEndDate =
      !endDate || appliedDate <= endDate;

    return matchesStatus && matchesStartDate && matchesEndDate;
  });

  // Export filtered applications to CSV
  const exportCSV = () => {
    const headers = [
      "Name",
      "Email",
      "Phone",
      "University",
      "Degree",
      "Status",
      "Applied Date",
    ];

    const rows = filteredApplicants.map((applicant) => [
      applicant.full_name,
      applicant.email,
      applicant.phone,
      applicant.university,
      applicant.degree,
      applicant.application_status,
      new Date(applicant.created_at).toLocaleDateString(),
    ]);

    const escapeCSV = (value) =>
      '"' + String(value ?? "").replace(/"/g, '""') + '"';

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "internship-applications.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  // Update applicant status
  const updateStatus = async (applicant, newStatus) => {
    if (applicant.application_status === newStatus) {
      return;
    }

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (
      userError ||
      !userData.user ||
      userData.user.app_metadata?.role !== "admin"
    ) {
      setMessage("Admin access verification failed.");
      navigate("/admin-login", { replace: true });
      return;
    }

    // Update application status
    const { error: updateError } = await supabase
      .from("applicants")
      .update({ application_status: newStatus })
      .eq("id", applicant.id);

    if (updateError) {
      setMessage(updateError.message);
      return;
    }

    // Save status history
    const { error: logError } = await supabase
      .from("status_logs")
      .insert({
        applicant_id: applicant.id,
        previous_status: applicant.application_status,
        new_status: newStatus,
        changed_by: userData.user.id,
      });

    if (logError) {
      await fetchApplicants();

      setMessage(
        "Status updated, but history could not be saved: " +
          logError.message
      );
      return;
    }

    // Generate mock email notification
    const emailResult = await sendStatusEmail(applicant, newStatus);

    await fetchApplicants();

    setMessage(
      "Application status updated successfully! " +
        emailResult.message
    );
  };

  // Check admin access before displaying dashboard
  if (isAdmin !== true) {
    return <p>Verifying admin access...</p>;
  }

  if (loading) {
    return <p>Loading applications...</p>;
  }

  return (
    <div className="admin-dashboard">
      <h2>Admin Dashboard</h2>
      <p>Manage Internship Applications</p>

      {message && <p>{message}</p>}

      <h3>Filtered Applications: {filteredApplicants.length}</h3>

      {/* Filters */}
      <div className="admin-filters">
        <label>Filter by Status: </label>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        <label>Start Date: </label>

        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <label>End Date: </label>

        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
      </div>

      {/* CSV Export */}
      <button
        onClick={exportCSV}
        disabled={filteredApplicants.length === 0}
      >
        Export CSV
      </button>

      {/* Applications Table */}
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>University</th>
            <th>Degree</th>
            <th>Status</th>
            <th>Applied Date</th>
          </tr>
        </thead>

        <tbody>
          {filteredApplicants.map((applicant) => (
            <tr key={applicant.id}>
              <td>{applicant.full_name}</td>
              <td>{applicant.email}</td>
              <td>{applicant.phone}</td>
              <td>{applicant.university}</td>
              <td>{applicant.degree}</td>

              {/* Admin Status Update */}
              <td>
                <select
                  value={applicant.application_status}
                  onChange={(e) =>
                    updateStatus(applicant, e.target.value)
                  }
                >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </td>

              <td>
                {new Date(
                  applicant.created_at
                ).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {filteredApplicants.length === 0 && (
        <p>No applications found.</p>
      )}
    </div>
  );
}

export default AdminDashboard;