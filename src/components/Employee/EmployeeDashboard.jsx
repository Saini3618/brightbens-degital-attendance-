import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { getMyStats, getTodayStatus, markAttendance, requestLeave, rejectLeave } from "../../api/sheets";
import Calendar from "../Calendar/Calendar";
import "./EmployeeDashboard.css";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year] = useState(now.getFullYear());
  const [stats, setStats] = useState(null);
  const [todayMarked, setTodayMarked] = useState(false);
  const [marking, setMarking] = useState(false);
  const [markMsg, setMarkMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t] = await Promise.all([
        getMyStats(user.employeeId, month, year),
        getTodayStatus(user.employeeId),
      ]);
      setStats(s);
      setTodayMarked(t.markedToday);
    } catch { /* offline – keep stale */ }
    setLoading(false);
  }, [user.employeeId, month, year]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleMark = async () => {
    setMarking(true); setMarkMsg("");
    try {
      const res = await markAttendance(user.employeeId);
      if (res.success) {
        setTodayMarked(true);
        setMarkMsg(res.isSunday
          ? "🌟 Sunday Bonus marked! Great dedication!"
          : "✅ Attendance marked successfully!");
        await loadData();
      } else {
        setMarkMsg("⚠️ " + (res.message || "Could not mark attendance."));
      }
    } catch {
      setMarkMsg("⚠️ Network error. Please try again.");
    }
    setMarking(false);
  };

  const handleRequestLeave = async (date) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const selDate = new Date(date);
    
    const status = stats?.calendarDays?.find(d => d.date === date)?.status;

    if (status === "OFF_PENDING") {
      if (window.confirm("Do you want to cancel this pending leave request?")) {
        setLoading(true);
        try {
          const res = await rejectLeave(user.employeeId, date);
          if (res.success) {
            alert("✅ Leave request cancelled.");
            await loadData();
          } else {
            alert("⚠️ " + res.message);
          }
        } catch { alert("⚠️ Network error."); }
        setLoading(false);
      }
      return;
    }

    if (selDate <= today) {
      alert("⚠️ You can only request leaves for future dates. To mark today's attendance, use the main button.");
      return;
    }

    if (status) {
      alert("⚠️ This date already has a record (Present/Approved). Contact admin to change.");
      return;
    }

    if (!window.confirm(`Do you want to request off for ${date}?`)) return;
    if (stats?.leaveBalance <= 0) {
      alert("⚠️ You have 0 leave balance left!");
      return;
    }
    
    setLoading(true);
    try {
      const res = await requestLeave(user.employeeId, date);
      if (res.success) {
        alert("✅ Leave request submitted! It will turn Red until Admin approves.");
        await loadData();
      } else {
        alert("⚠️ " + res.message);
      }
    } catch {
      alert("⚠️ Network error.");
    }
    setLoading(false);
  };

  const isSunday = now.getDay() === 0;
  const todayStr = now.toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" });

  return (
    <div className="page emp-page">
      <div className="container">

        {/* Header */}
        <div className="emp-header fade-up">
          <div>
            <h1 className="emp-greeting">
              Good {getGreeting()}, <span className="grad-text">{user.name?.split(" ")[0]}</span> 👋
            </h1>
            <p className="emp-date">{todayStr}{isSunday ? " • 🌟 Sunday" : ""}</p>
          </div>
          <div className="emp-id-badge badge badge-cyan">ID: {user.employeeId}</div>
        </div>

        {/* Mark Attendance Hero */}
        <div className="mark-hero card card-grad fade-up" style={{ animationDelay: ".08s" }}>
          <div className="mark-hero-inner">
            <div className="mark-status-col">
              <div className={`mark-status-dot ${todayMarked ? "dot-green" : "dot-gold"}`}>
                <div className="dot-ring" />
              </div>
              <div>
                <p className="mark-status-label">Today's Status</p>
                <p className={`mark-status-val ${todayMarked ? "text-green" : "text-gold"}`}>
                  {todayMarked ? "Present ✓" : "Not Marked"}
                </p>
              </div>
            </div>
            <div className="mark-btn-col">
              {!todayMarked ? (
                <button
                  id="btn-mark-attendance"
                  className={`btn-mark ${isSunday ? "btn-mark-sunday" : ""} ${marking ? "btn-mark-loading" : ""}`}
                  onClick={handleMark}
                  disabled={marking}
                  aria-label="Mark today's attendance"
                >
                  {marking
                    ? <><span className="spinner spinner-dark" /> Marking…</>
                    : isSunday
                      ? <><span>🌟</span> Mark Sunday Bonus</>
                      : <><span>✅</span> Mark Attendance</>
                  }
                </button>
              ) : (
                <div className="btn-mark btn-mark-done">
                  <span>✅</span> Attendance Marked
                </div>
              )}
            </div>
          </div>
          {markMsg && (
            <div className={`mark-msg ${markMsg.startsWith("⚠️") ? "mark-msg-warn" : "mark-msg-ok"}`}>
              {markMsg}
            </div>
          )}
        </div>

        {/* Stats Row */}
        <div className="stats-grid fade-up" style={{ animationDelay: ".15s" }}>
          <StatCard
            loading={loading}
            icon="📅"
            label="Present Days"
            value={stats?.present ?? "—"}
            color="green"
            sub={`${month > now.getMonth() + 1 ? 0 : stats?.workingDays ?? "…"} working days`}
          />
          <StatCard
            loading={loading}
            icon="🎟️"
            label="Leave Balance"
            value={stats?.leaveBalance ?? "24"}
            color="purple"
            sub="Remaining days"
          />
          <StatCard
            loading={loading}
            icon="🏖️"
            label="Leaves Taken"
            value={stats?.leaves ?? "—"}
            color="red"
            sub="This month"
          />
          <StatCard
            loading={loading}
            icon="🌟"
            label="Sunday Bonus"
            value={stats?.sundayBonus ?? "—"}
            color="gold"
            sub={`+${stats?.sundayBonus ?? 0} to balance`}
          />
        </div>

        {/* Calendar Section */}
        <div className="cal-section fade-up" style={{ animationDelay: ".22s" }}>
          <div className="cal-section-head">
            <h2>Monthly Calendar</h2>
            <div className="month-selector">
              {MONTHS.map((m, i) => (
                <button
                  key={m}
                  id={`month-btn-${i+1}`}
                  className={`month-btn ${month === i+1 ? "active" : ""} ${i+1 > now.getMonth()+1 && year >= now.getFullYear() ? "disabled" : ""}`}
                  onClick={() => i+1 <= now.getMonth()+1 && setMonth(i+1)}
                  disabled={i+1 > now.getMonth()+1 && year >= now.getFullYear()}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {loading
            ? <div className="skeleton" style={{ height: 240, borderRadius: 16 }} />
            : <Calendar
                month={month}
                year={year}
                attendanceDays={stats?.calendarDays || []}
                onDateClick={handleRequestLeave}
              />
          }

          <div className="cal-legend">
            {[
              { cls:"present",      label:"Present" },
              { cls:"off-pending",  label:"Off Requested (Red) ⏳" },
              { cls:"off-approved", label:"Off Approved (Green) 🏖️" },
              { cls:"absent",       label:"Absent" },
              { cls:"sunday",       label:"Sunday" },
              { cls:"sun-work",     label:"Sunday Worked 🌟" },
              { cls:"future clickable", label:"Future (Click to Request)" },
            ].map(({ cls, label }) => (
              <div key={cls} className="legend-item">
                <div className={`cal-day ${cls} legend-dot`} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

function StatCard({ loading, icon, label, value, color, sub }) {
  return (
    <div className={`stat-card card card-glow stat-${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-label">{label}</div>
      {loading
        ? <div className="skeleton" style={{ height: 40, width: 80, borderRadius: 8, marginTop: 4 }} />
        : <div className="stat-value">{value}</div>
      }
      <div className="stat-sub">{sub}</div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Morning";
  if (h < 17) return "Afternoon";
  return "Evening";
}
