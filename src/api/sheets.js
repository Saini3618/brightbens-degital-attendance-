// ============================================================
//  Brightbens Digital — Google Apps Script API Layer
//  Replace GAS_URL with your deployed Web App URL
// ============================================================

export const GAS_URL = import.meta.env.VITE_GAS_URL || "https://script.google.com/macros/s/AKfycbxOX3MFKhKBxS1RiciwVdaeZsJxrdAgnkJyjwJJFZJe_N_t6Am3jQ62suOftj1KUuu9/exec";

async function callGAS(params) {
  const url = new URL(GAS_URL);
  Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, v));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
  return res.json();
}

async function postGAS(body) {
  const res = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
  return res.json();
}

// ── Auth ──────────────────────────────────────────────────
export async function loginUser(username, password) {
  return postGAS({ action: "login", username, password });
}

// ── Employee ──────────────────────────────────────────────
export async function markAttendance(employeeId) {
  return postGAS({ action: "markAttendance", employeeId });
}

export async function getMyStats(employeeId, month, year) {
  return callGAS({ action: "myStats", employeeId, month, year });
}

export async function getTodayStatus(employeeId) {
  return callGAS({ action: "todayStatus", employeeId });
}

// ── Admin ─────────────────────────────────────────────────
export async function getTodayOverview() {
  return callGAS({ action: "todayOverview" });
}

export async function getMonthlySummary(month, year) {
  return callGAS({ action: "monthlySummary", month, year });
}

export async function getEmployeeCalendar(employeeId, month, year) {
  return callGAS({ action: "employeeCalendar", employeeId, month, year });
}

export async function getAllEmployees() {
  return callGAS({ action: "getAllEmployees" });
}
