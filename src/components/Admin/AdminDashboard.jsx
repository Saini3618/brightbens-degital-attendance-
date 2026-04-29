import { useState, useEffect, useCallback } from "react";
import { getTodayOverview, getMonthlySummary, getAllEmployees, getEmployeeCalendar, addEmployee, deleteEmployee, updateEmployee, getPendingLeaves, approveLeave, rejectLeave, adminMarkAttendance, updateLeaveBalance } from "../../api/sheets";
import Calendar from "../Calendar/Calendar";
import "./AdminDashboard.css";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function AdminDashboard() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year] = useState(now.getFullYear());

  const [overview, setOverview]       = useState(null);
  const [summary, setSummary]         = useState([]);
  const [loadingOv, setLoadingOv]     = useState(true);
  const [loadingSum, setLoadingSum]   = useState(true);
  const [searchQ, setSearchQ]         = useState("");
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empCalendar, setEmpCalendar] = useState(null);
  const [calLoading, setCalLoading]   = useState(false);
  const [activeTab, setActiveTab]     = useState("overview");
  const [exporting, setExporting]     = useState(false);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [leaveLoading, setLeaveLoading] = useState(false);

  // Manage Employees state
  const [allEmployees, setAllEmployees]     = useState([]);
  const [empLoading, setEmpLoading]         = useState(false);
  const [showAddForm, setShowAddForm]       = useState(false);
  const [addLoading, setAddLoading]         = useState(false);
  const [addMsg, setAddMsg]                 = useState({ type: "", text: "" });
  const [deleteConfirm, setDeleteConfirm]   = useState(null);
  const [deleteLoading, setDeleteLoading]   = useState(false);
  const [empSearch, setEmpSearch]           = useState("");
  const [form, setForm] = useState({ employeeId: "", name: "", username: "", password: "" });
  const [showFormPass, setShowFormPass]     = useState(false);

  // Edit Employee state
  const [editEmp, setEditEmp]               = useState(null);
  const [editForm, setEditForm]             = useState({ name: "", username: "", password: "" });
  const [editLoading, setEditLoading]       = useState(false);
  const [showEditPass, setShowEditPass]     = useState(false);

  const loadOverview = useCallback(async () => {
    setLoadingOv(true);
    try { setOverview(await getTodayOverview()); } catch {}
    setLoadingOv(false);
  }, []);

  const loadSummary = useCallback(async () => {
    setLoadingSum(true);
    try { setSummary((await getMonthlySummary(month, year)).employees || []); } catch {}
    setLoadingSum(false);
  }, [month, year]);

  const loadAllEmployees = useCallback(async () => {
    setEmpLoading(true);
    try { setAllEmployees((await getAllEmployees()).employees || []); } catch {}
    setEmpLoading(false);
  }, []);

  const loadPendingLeaves = useCallback(async () => {
    setLeaveLoading(true);
    try {
      const res = await getPendingLeaves();
      setPendingLeaves(res.pending || []);
    } catch {}
    setLeaveLoading(false);
  }, []);

  useEffect(() => { loadOverview(); }, [loadOverview]);
  useEffect(() => { loadSummary(); },  [loadSummary]);
  useEffect(() => { if (activeTab === "manage") loadAllEmployees(); }, [activeTab, loadAllEmployees]);
  useEffect(() => { if (activeTab === "leaves") loadPendingLeaves(); }, [activeTab, loadPendingLeaves]);

  const openEmpProfile = async (emp) => {
    setSelectedEmp(emp); setCalLoading(true); setEmpCalendar(null);
    try {
      const cal = await getEmployeeCalendar(emp.employeeId, month, year);
      setEmpCalendar(cal);
    } catch {}
    setCalLoading(false);
  };

  const filtered = summary.filter(e =>
    !searchQ || e.name?.toLowerCase().includes(searchQ.toLowerCase()) ||
    e.employeeId?.toLowerCase().includes(searchQ.toLowerCase())
  );

  const filteredEmps = allEmployees.filter(e =>
    !empSearch ||
    e.name?.toLowerCase().includes(empSearch.toLowerCase()) ||
    e.employeeId?.toLowerCase().includes(empSearch.toLowerCase()) ||
    e.username?.toLowerCase().includes(empSearch.toLowerCase())
  );

  const exportCSV = () => {
    setExporting(true);
    const rows = [["Employee ID","Name","Present Days","Leave Days","Sundays Worked","Attendance %"]];
    summary.forEach(e => {
      const pct = e.workingDays ? Math.round((e.present / e.workingDays) * 100) : 0;
      rows.push([e.employeeId, e.name, e.present, e.leaves, e.sundayBonus, `${pct}%`]);
    });
    const csv = rows.map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `brightbens_attendance_${MONTHS[month-1]}_${year}.csv`;
    a.click();
    setExporting(false);
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    const { employeeId, name, username, password } = form;
    if (!employeeId.trim() || !name.trim() || !username.trim() || !password.trim()) {
      setAddMsg({ type: "error", text: "Please fill all fields." }); return;
    }
    if (password.length < 6) {
      setAddMsg({ type: "error", text: "Password must be at least 6 characters." }); return;
    }
    setAddLoading(true); setAddMsg({ type: "", text: "" });
    try {
      const res = await addEmployee(employeeId.trim(), name.trim(), username.trim(), password.trim());
      if (res.success) {
        setAddMsg({ type: "success", text: "✅ " + res.message });
        setForm({ employeeId: "", name: "", username: "", password: "" });
        setShowAddForm(false);
        loadAllEmployees();
        loadOverview();
      } else {
        setAddMsg({ type: "error", text: "❌ " + (res.message || "Failed to add employee.") });
      }
    } catch {
      setAddMsg({ type: "error", text: "❌ Cannot reach server. Check your internet." });
    }
    setAddLoading(false);
  };

  const handleDeleteEmployee = async (empId) => {
    setDeleteLoading(true);
    try {
      const res = await deleteEmployee(empId);
      if (res.success) {
        setDeleteConfirm(null);
        loadAllEmployees();
        loadOverview();
        setAddMsg({ type: "success", text: "✅ Employee deleted successfully." });
      } else {
        setAddMsg({ type: "error", text: "❌ " + (res.message || "Failed to delete.") });
        setDeleteConfirm(null);
      }
    } catch {
      setAddMsg({ type: "error", text: "❌ Cannot reach server." });
      setDeleteConfirm(null);
    }
    setDeleteLoading(false);
  };

  const openEditModal = (emp) => {
    setEditEmp(emp);
    setEditForm({ name: emp.name, username: emp.username, password: "" });
    setShowEditPass(false);
    setAddMsg({ type: "", text: "" });
  };

  const handleEditEmployee = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) { setAddMsg({ type: "error", text: "Name cannot be empty." }); return; }
    if (!editForm.username.trim()) { setAddMsg({ type: "error", text: "Username cannot be empty." }); return; }
    if (editForm.password && editForm.password.length < 6) {
      setAddMsg({ type: "error", text: "Password must be at least 6 characters (leave blank to keep unchanged)." }); return;
    }
    setEditLoading(true); setAddMsg({ type: "", text: "" });
    try {
      const res = await updateEmployee(
        editEmp.employeeId,
        editForm.name.trim(),
        editForm.username.trim(),
        editForm.password.trim() || null
      );
      if (res.success) {
        setEditEmp(null);
        loadAllEmployees();
        setAddMsg({ type: "success", text: "✅ Employee updated successfully!" });
      } else {
        setAddMsg({ type: "error", text: "❌ " + (res.message || "Failed to update.") });
      }
    } catch {
      setAddMsg({ type: "error", text: "❌ Cannot reach server." });
    }
    setEditLoading(false);
  };

  const handleApproveLeave = async (empId, date) => {
    if (!window.confirm("Approve this leave request?")) return;
    setLeaveLoading(true);
    try {
      const res = await approveLeave(empId, date);
      if (res.success) {
        alert("✅ Leave Approved!");
        loadPendingLeaves();
        loadOverview();
      }
    } catch { alert("Network error."); }
    setLeaveLoading(false);
  };

  const handleRejectLeave = async (empId, date) => {
    if (!window.confirm("Reject/Cancel this leave request?")) return;
    setLeaveLoading(true);
    try {
      const res = await rejectLeave(empId, date);
      if (res.success) {
        alert("✅ Leave Rejected/Cancelled.");
        loadPendingLeaves();
      }
    } catch { alert("Network error."); }
    setLeaveLoading(false);
  };

  const handleAdminMark = async (date) => {
    const status = window.confirm(`Mark ${date} as "Present"? (Click Cancel for "Sunday Work")`) 
      ? "Present" 
      : (window.confirm(`Mark ${date} as "Sunday Work"?`) ? "Sunday Work" : null);
    
    if (!status) return;

    setCalLoading(true);
    try {
      const res = await adminMarkAttendance(selectedEmp.employeeId, date, status);
      if (res.success) {
        alert("✅ " + res.message);
        // Refresh profile data
        const cal = await getEmployeeCalendar(selectedEmp.employeeId, month, year);
        setEmpCalendar(cal);
        loadOverview();
        loadSummary();
      }
    } catch { alert("Network error."); }
    setCalLoading(false);
  };

  const handleAdjustBalance = async () => {
    const newVal = window.prompt(`Update Leave Balance for ${selectedEmp.name}:`, empCalendar?.leaveBalance);
    if (newVal === null || newVal === "" || isNaN(newVal)) return;

    setCalLoading(true);
    try {
      const res = await updateLeaveBalance(selectedEmp.employeeId, parseInt(newVal));
      if (res.success) {
        alert("✅ " + res.message);
        const cal = await getEmployeeCalendar(selectedEmp.employeeId, month, year);
        setEmpCalendar(cal);
      }
    } catch { alert("Network error."); }
    setCalLoading(false);
  };

  const todayStr = now.toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" });

  return (
    <div className="page admin-page">
      <div className="container">

        {/* Header */}
        <div className="admin-header fade-up">
          <div>
            <h1>Command Center <span className="grad-text">Admin Panel</span></h1>
            <p className="admin-date">{todayStr}</p>
          </div>
          <button id="btn-export-csv" className="btn btn-primary" onClick={exportCSV} disabled={exporting || loadingSum}>
            {exporting ? <span className="spinner spinner-dark" /> : "⬇️"}
            Export CSV
          </button>
        </div>

        {/* Top Stats */}
        <div className="admin-stats-row fade-up" style={{ animationDelay: ".07s" }}>
          <AdminStat loading={loadingOv} icon="👥" label="Total Employees" value={overview?.total ?? "—"} color="cyan" />
          <AdminStat loading={loadingOv} icon="✅" label="Present Today"   value={overview?.presentToday ?? "—"} color="green" />
          <AdminStat loading={loadingOv} icon="🏖️" label="Off Today"       value={overview?.absentToday ?? "—"} color="red" />
          <AdminStat loading={loadingOv} icon="🌟" label="Sunday Workers"  value={overview?.sundayWorkers ?? "—"} color="gold" />
        </div>

        {/* Tabs */}
        <div className="admin-tabs fade-up" style={{ animationDelay: ".12s" }}>
          {[
            ["overview","📋 Today's Overview"],
            ["monthly","📊 Monthly Summary"],
            ["leaves", "🏖️ Leave Requests"],
            ["manage","👤 Manage Employees"]
          ].map(([id, label]) => (
            <button key={id} id={`tab-admin-${id}`}
              className={`admin-tab ${activeTab === id ? "active" : ""}`}
              onClick={() => { setActiveTab(id); setAddMsg({ type: "", text: "" }); }}>
              {label}
              {id === "leaves" && pendingLeaves.length > 0 && <span className="tab-badge">{pendingLeaves.length}</span>}
            </button>
          ))}
        </div>

        {/* Today's Overview */}
        {activeTab === "overview" && (
          <div className="fade-in">
            <div className="today-grid">
              <div>
                <h3 className="section-title">
                  <span className="dot-green-sm" /> Present Today
                  <span className="count-badge badge-green">{overview?.presentList?.length ?? 0}</span>
                </h3>
                <div className="emp-list">
                  {loadingOv
                    ? [1,2,3].map(i => <div key={i} className="skeleton" style={{ height:56, borderRadius:12, marginBottom:8 }} />)
                    : (overview?.presentList || []).length === 0
                      ? <EmptyState msg="No one has marked attendance yet today." />
                      : (overview.presentList || []).map(e => (
                        <EmpRow key={e.employeeId} emp={e} status="present" onClick={() => openEmpProfile(e)} />
                      ))
                  }
                </div>
              </div>
              <div>
                <h3 className="section-title">
                  <span className="dot-red-sm" /> Off Today
                  <span className="count-badge badge-red">{overview?.absentList?.length ?? 0}</span>
                </h3>
                <div className="emp-list">
                  {loadingOv
                    ? [1,2,3].map(i => <div key={i} className="skeleton" style={{ height:56, borderRadius:12, marginBottom:8 }} />)
                    : (overview?.absentList || []).length === 0
                      ? <EmptyState msg="Everyone is present! 🎉" />
                      : (overview.absentList || []).map(e => (
                        <EmpRow key={e.employeeId} emp={e} status="absent" onClick={() => openEmpProfile(e)} />
                      ))
                  }
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Monthly Summary */}
        {activeTab === "monthly" && (
          <div className="fade-in">
            <div className="summary-toolbar">
              <input
                id="search-employees"
                className="input search-input"
                placeholder="🔍  Search employee name or ID…"
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
              />
              <div className="month-selector">
                {MONTHS.map((m, i) => (
                  <button key={m} id={`admin-month-${i+1}`}
                    className={`month-btn ${month === i+1 ? "active" : ""} ${i+1 > now.getMonth()+1 ? "disabled" : ""}`}
                    onClick={() => i+1 <= now.getMonth()+1 && setMonth(i+1)}
                    disabled={i+1 > now.getMonth()+1}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Employee</th>
                    <th>ID</th>
                    <th>Present</th>
                    <th>Leaves</th>
                    <th>🌟 Sunday</th>
                    <th>Attendance %</th>
                    <th>Status</th>
                    <th>Profile</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingSum
                    ? Array(5).fill(0).map((_, i) => (
                      <tr key={i}>
                        {Array(9).fill(0).map((__, j) => (
                          <td key={j}><div className="skeleton" style={{ height:18, borderRadius:4 }} /></td>
                        ))}
                      </tr>
                    ))
                    : filtered.length === 0
                      ? <tr><td colSpan={9} style={{ textAlign:"center", color:"var(--text3)", padding:"40px" }}>No employees found.</td></tr>
                      : filtered.map((e, i) => {
                          const pct = e.workingDays ? Math.round((e.present / e.workingDays) * 100) : 0;
                          return (
                            <tr key={e.employeeId}>
                              <td style={{ color:"var(--text3)" }}>{i + 1}</td>
                              <td>
                                <div className="emp-cell">
                                  <div className="emp-avatar-sm">{e.name?.[0]?.toUpperCase()}</div>
                                  <span className="emp-name-td">{e.name}</span>
                                </div>
                              </td>
                              <td><span className="badge badge-cyan" style={{ fontSize:".7rem" }}>{e.employeeId}</span></td>
                              <td><span style={{ color:"var(--green)", fontWeight:700 }}>{e.present}</span></td>
                              <td><span style={{ color:"var(--red)", fontWeight:700 }}>{e.leaves}</span></td>
                              <td>
                                {e.sundayBonus > 0
                                  ? <span className="badge badge-gold">+{e.sundayBonus}</span>
                                  : <span style={{ color:"var(--text3)" }}>—</span>}
                              </td>
                              <td>
                                <div className="pct-bar-wrap">
                                  <div className="pct-bar" style={{ "--pct": `${pct}%`, "--c": pct >= 75 ? "var(--green)" : pct >= 50 ? "var(--gold)" : "var(--red)" }} />
                                  <span className="pct-label" style={{ color: pct >= 75 ? "var(--green)" : pct >= 50 ? "var(--gold)" : "var(--red)" }}>{pct}%</span>
                                </div>
                              </td>
                              <td>
                                <span className={`badge ${pct >= 75 ? "badge-green" : pct >= 50 ? "badge-gold" : "badge-red"}`}>
                                  {pct >= 75 ? "Good" : pct >= 50 ? "Average" : "Low"}
                                </span>
                              </td>
                              <td>
                                <button id={`btn-profile-${e.employeeId}`} className="btn btn-ghost btn-xs"
                                  onClick={() => openEmpProfile(e)}>View</button>
                              </td>
                            </tr>
                          );
                        })
                  }
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Leave Requests Tab ── */}
        {activeTab === "leaves" && (
          <div className="fade-in">
            <h3 className="section-title">Pending Leave Requests</h3>
            <div className="leave-requests-grid">
              {leaveLoading && pendingLeaves.length === 0
                ? [1,2].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 16, marginBottom: 16 }} />)
                : pendingLeaves.length === 0
                  ? <EmptyState msg="No pending leave requests! 🙌" />
                  : pendingLeaves.map((lr) => (
                    <div key={`${lr.employeeId}-${lr.date}`} className="leave-card card card-glow">
                      <div className="leave-card-header">
                        <div className="emp-avatar-sm">{lr.name[0]}</div>
                        <div className="leave-emp-info">
                          <p className="leave-emp-name">{lr.name}</p>
                          <p className="leave-emp-id">{lr.employeeId}</p>
                        </div>
                        <div className="leave-date-badge">📅 {lr.date}</div>
                      </div>
                      <div className="leave-actions">
                        <button className="btn btn-ghost btn-xs" style={{ color: "var(--red)" }} onClick={() => handleRejectLeave(lr.employeeId, lr.date)}>
                          Reject
                        </button>
                        <button className="btn btn-primary btn-xs" onClick={() => handleApproveLeave(lr.employeeId, lr.date)}>
                          Approve
                        </button>
                      </div>
                    </div>
                  ))
              }
            </div>
          </div>
        )}

        {/* ── Manage Employees Tab ── */}
        {activeTab === "manage" && (
          <div className="fade-in">

            {/* Alert message */}
            {addMsg.text && (
              <div className={`manage-alert ${addMsg.type === "success" ? "manage-alert-success" : "manage-alert-error"}`}>
                {addMsg.text}
                <button className="manage-alert-close" onClick={() => setAddMsg({ type: "", text: "" })}>✕</button>
              </div>
            )}

            {/* Toolbar */}
            <div className="manage-toolbar">
              <input
                className="input search-input"
                placeholder="🔍  Search by name, ID, username…"
                value={empSearch}
                onChange={e => setEmpSearch(e.target.value)}
              />
              <button
                id="btn-add-employee"
                className="btn btn-primary"
                onClick={() => { setShowAddForm(s => !s); setAddMsg({ type: "", text: "" }); }}
              >
                {showAddForm ? "✕ Cancel" : "➕ Add Employee"}
              </button>
            </div>

            {/* Add Employee Form */}
            {showAddForm && (
              <div className="add-emp-form card card-grad fade-in">
                <h3 className="add-emp-title">👤 Add New Employee</h3>
                <form onSubmit={handleAddEmployee} noValidate>
                  <div className="add-emp-grid">
                    <div className="input-wrap">
                      <label htmlFor="new-emp-id">Employee ID</label>
                      <input id="new-emp-id" className="input" type="text"
                        placeholder="e.g. EMP006"
                        value={form.employeeId}
                        onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}
                      />
                    </div>
                    <div className="input-wrap">
                      <label htmlFor="new-emp-name">Full Name</label>
                      <input id="new-emp-name" className="input" type="text"
                        placeholder="e.g. Rohit Kumar"
                        value={form.name}
                        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      />
                    </div>
                    <div className="input-wrap">
                      <label htmlFor="new-emp-username">Username</label>
                      <input id="new-emp-username" className="input" type="text"
                        placeholder="e.g. rohit"
                        value={form.username}
                        onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                      />
                    </div>
                    <div className="input-wrap">
                      <label htmlFor="new-emp-password">Password</label>
                      <div className="pass-wrap">
                        <input id="new-emp-password" className="input"
                          type={showFormPass ? "text" : "password"}
                          placeholder="Min. 6 characters"
                          value={form.password}
                          onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                        />
                        <button type="button" className="pass-toggle" onClick={() => setShowFormPass(s => !s)}>
                          {showFormPass ? "🙈" : "👁️"}
                        </button>
                      </div>
                    </div>
                  </div>
                  {addMsg.text && (
                    <div className={`manage-alert ${addMsg.type === "success" ? "manage-alert-success" : "manage-alert-error"}`} style={{ marginTop: 8 }}>
                      {addMsg.text}
                    </div>
                  )}
                  <div className="add-emp-actions">
                    <button type="button" className="btn fp-back-btn" onClick={() => { setShowAddForm(false); setAddMsg({ type: "", text: "" }); }}>
                      Cancel
                    </button>
                    <button id="btn-submit-add-employee" type="submit" className="btn btn-primary" disabled={addLoading}>
                      {addLoading ? <span className="spinner spinner-dark" /> : null}
                      {addLoading ? "Adding…" : "Add Employee"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Employee List */}
            <div className="manage-emp-list">
              {empLoading
                ? [1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 68, borderRadius: 12, marginBottom: 10 }} />)
                : filteredEmps.length === 0
                  ? <EmptyState msg={empSearch ? "No employees match your search." : "No employees found. Add one above!"} />
                  : filteredEmps.map((emp, idx) => (
                    <div key={emp.employeeId} className="manage-emp-row card">
                      <div className="manage-emp-left">
                        <div className="emp-avatar-sm" style={{ background: `hsl(${(idx * 67) % 360}, 60%, 35%)` }}>
                          {emp.name?.[0]?.toUpperCase()}
                        </div>
                        <div className="manage-emp-info">
                          <span className="emp-row-name">{emp.name}</span>
                          <div className="manage-emp-meta">
                            <span className="badge badge-cyan" style={{ fontSize: ".68rem" }}>{emp.employeeId}</span>
                            <span className="manage-emp-uname">@{emp.username}</span>
                          </div>
                        </div>
                      </div>
                      <div className="manage-emp-actions">
                        <button
                          id={`btn-edit-${emp.employeeId}`}
                          className="btn btn-ghost btn-xs"
                          onClick={() => openEditModal(emp)}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          id={`btn-delete-${emp.employeeId}`}
                          className="btn btn-danger-ghost btn-xs"
                          onClick={() => setDeleteConfirm(emp)}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  ))
              }
            </div>

            <p className="manage-count">
              Total: <strong>{allEmployees.length}</strong> employees
            </p>
          </div>
        )}
      </div>

      {/* Employee Profile Modal */}
      {selectedEmp && (
        <div className="modal-backdrop" onClick={() => setSelectedEmp(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="emp-avatar-lg">{selectedEmp.name?.[0]?.toUpperCase()}</div>
              <div>
                <h2 className="modal-emp-name">{selectedEmp.name}</h2>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:6 }}>
                  <span className="badge badge-cyan">ID: {selectedEmp.employeeId}</span>
                  {empCalendar?.sundayBonus > 0 && <span className="badge badge-gold">🌟 {empCalendar.sundayBonus} Sunday Bonus</span>}
                </div>
              </div>
              <button className="modal-close btn btn-ghost" onClick={() => setSelectedEmp(null)} aria-label="Close">✕</button>
            </div>

            <div className="modal-stats">
              {[
                { label:"Leave Balance", value: empCalendar?.leaveBalance ?? "…", color:"purple" },
                { label:"Present", value: empCalendar?.present ?? "…", color:"green" },
                { label:"Leaves",  value: empCalendar?.leaves  ?? "…", color:"red" },
                { label:"Sunday Bonus", value: empCalendar?.sundayBonus ?? "…", color:"gold" },
              ].map(s => (
                <div key={s.label} className={`modal-stat stat-${s.color}`} style={{ position: "relative" }}>
                  <span className="stat-label">{s.label}</span>
                  <span className="stat-value" style={{ fontSize:"1.6rem" }}>{s.value}</span>
                  {s.label === "Leave Balance" && (
                    <button className="btn-ghost btn-xs" 
                      style={{ position: "absolute", top: 4, right: 4, padding: "2px 6px", fontSize: "0.6rem" }}
                      onClick={handleAdjustBalance}>
                      ✏️ Edit
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div style={{ padding:"0 24px 24px" }}>
              <p style={{ fontSize:".8rem", color:"var(--text3)", marginBottom:12, fontWeight:600, textTransform:"uppercase", letterSpacing:".06em" }}>
                {MONTHS[month-1]} {year} Calendar
              </p>
              {calLoading
                ? <div className="skeleton" style={{ height:200, borderRadius:12 }} />
                : <Calendar 
                    month={month} 
                    year={year} 
                    attendanceDays={empCalendar?.calendarDays || []} 
                    onDateClick={handleAdminMark}
                  />
              }
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => !deleteLoading && setDeleteConfirm(null)}>
          <div className="delete-modal card" onClick={e => e.stopPropagation()}>
            <div className="delete-modal-icon">⚠️</div>
            <h3 className="delete-modal-title">Delete Employee?</h3>
            <p className="delete-modal-desc">
              Are you sure you want to delete <strong>{deleteConfirm.name}</strong> ({deleteConfirm.employeeId})?
              <br />This action cannot be undone.
            </p>
            <div className="delete-modal-actions">
              <button className="btn fp-back-btn" onClick={() => setDeleteConfirm(null)} disabled={deleteLoading}>
                Cancel
              </button>
              <button
                id="btn-confirm-delete"
                className="btn btn-danger"
                onClick={() => handleDeleteEmployee(deleteConfirm.employeeId)}
                disabled={deleteLoading}
              >
                {deleteLoading ? <span className="spinner" /> : "🗑️ Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Employee Modal */}
      {editEmp && (
        <div className="modal-backdrop" onClick={() => !editLoading && setEditEmp(null)}>
          <div className="edit-modal card" onClick={e => e.stopPropagation()}>
            <div className="edit-modal-header">
              <div className="emp-avatar-sm" style={{ width: 42, height: 42, fontSize: "1.1rem" }}>
                {editEmp.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <h3 className="edit-modal-title">Edit Employee</h3>
                <span className="badge badge-cyan" style={{ fontSize: ".68rem" }}>{editEmp.employeeId}</span>
              </div>
              <button className="modal-close btn btn-ghost" onClick={() => setEditEmp(null)} style={{ top: 14, right: 14 }}>✕</button>
            </div>

            <form onSubmit={handleEditEmployee} noValidate className="edit-modal-body">
              <div className="input-wrap">
                <label htmlFor="edit-emp-name">Full Name</label>
                <input
                  id="edit-emp-name"
                  className="input"
                  type="text"
                  value={editForm.name}
                  onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Employee full name"
                />
              </div>
              <div className="input-wrap">
                <label htmlFor="edit-emp-username">Username</label>
                <input
                  id="edit-emp-username"
                  className="input"
                  type="text"
                  value={editForm.username}
                  onChange={e => setEditForm(f => ({ ...f, username: e.target.value }))}
                  placeholder="Login username"
                />
              </div>
              <div className="input-wrap">
                <label htmlFor="edit-emp-password">New Password <span style={{ color: "var(--text3)", fontWeight: 400 }}>(leave blank to keep)</span></label>
                <div className="pass-wrap">
                  <input
                    id="edit-emp-password"
                    className="input"
                    type={showEditPass ? "text" : "password"}
                    value={editForm.password}
                    onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Min. 6 characters"
                    autoComplete="new-password"
                  />
                  <button type="button" className="pass-toggle" onClick={() => setShowEditPass(s => !s)}>
                    {showEditPass ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              {addMsg.text && (
                <div className={`manage-alert ${addMsg.type === "success" ? "manage-alert-success" : "manage-alert-error"}`}>
                  {addMsg.text}
                </div>
              )}

              <div className="edit-modal-actions">
                <button type="button" className="btn fp-back-btn" onClick={() => setEditEmp(null)} disabled={editLoading}>
                  Cancel
                </button>
                <button id="btn-confirm-edit" type="submit" className="btn btn-primary" disabled={editLoading}>
                  {editLoading ? <span className="spinner spinner-dark" /> : null}
                  {editLoading ? "Saving…" : "💾 Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminStat({ loading, icon, label, value, color }) {
  return (
    <div className={`stat-card card card-glow stat-${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-label">{label}</div>
      {loading ? <div className="skeleton" style={{ height:36, width:60, borderRadius:8, marginTop:4 }} />
        : <div className="stat-value">{value}</div>}
    </div>
  );
}

function EmpRow({ emp, status, onClick }) {
  return (
    <div className={`emp-row card ${status === "present" ? "emp-row-present" : "emp-row-absent"}`} onClick={onClick}>
      <div className="emp-avatar-sm">{emp.name?.[0]?.toUpperCase()}</div>
      <div className="emp-row-info">
        <span className="emp-row-name">{emp.name}</span>
        <span className="emp-row-id">{emp.employeeId}</span>
      </div>
      {status === "present" && <span className="badge badge-green">{emp.loginTime || "Present"}</span>}
      {status === "absent"  && <span className="badge badge-red">Off</span>}
      <span className="emp-row-arrow">›</span>
    </div>
  );
}

function EmptyState({ msg }) {
  return <div className="empty-state">{msg}</div>;
}
