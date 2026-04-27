// ============================================================
//  BRIGHTBENS DIGITAL — Google Apps Script API
//  Paste this entire file into your GAS editor and deploy.
//  Sheet: https://sheets.google.com  → Extensions → Apps Script
// ============================================================

const SHEET_ID   = SpreadsheetApp.getActiveSpreadsheet().getId();
const SS         = SpreadsheetApp.getActiveSpreadsheet();

// ── Sheet accessors ───────────────────────────────────────
function getAttendanceSheet() { return SS.getSheetByName("Attendance") || SS.insertSheet("Attendance"); }
function getUsersSheet()      { return SS.getSheetByName("Users")      || SS.insertSheet("Users"); }

// ── Helpers ───────────────────────────────────────────────
function todayIST() {
  const now = new Date();
  // Force IST (UTC+5:30)
  const ist = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
  return Utilities.formatDate(ist, "Asia/Kolkata", "yyyy-MM-dd");
}

function isSundayDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.getDay() === 0;
}

function pad(n) { return String(n).padStart(2, "0"); }

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── Setup: Initialize Sheet Headers ──────────────────────
function setupSheets() {
  const att = getAttendanceSheet();
  if (att.getLastRow() === 0) {
    att.appendRow(["Date", "EmployeeID", "EmployeeName", "LoginTime", "IsSunday", "Status"]);
    att.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#1a1a2e").setFontColor("#F5C842");
  }

  const usr = getUsersSheet();
  if (usr.getLastRow() === 0) {
    usr.appendRow(["EmployeeID", "Name", "Username", "Password", "Role"]);
    usr.getRange(1, 1, 1, 5).setFontWeight("bold").setBackground("#1a1a2e").setFontColor("#F5C842");
    // Seed admin account
    usr.appendRow(["ADMIN001", "Admin", "admin", "brightbens@2024", "admin"]);
    // Seed sample employees (remove/edit as needed)
    usr.appendRow(["EMP001", "Rahul Sharma",  "rahul",  "pass123", "employee"]);
    usr.appendRow(["EMP002", "Priya Singh",   "priya",  "pass123", "employee"]);
    usr.appendRow(["EMP003", "Amit Kumar",    "amit",   "pass123", "employee"]);
    usr.appendRow(["EMP004", "Neha Gupta",    "neha",   "pass123", "employee"]);
    usr.appendRow(["EMP005", "Sanjay Verma",  "sanjay", "pass123", "employee"]);
  }
}

// ── GET Handler ───────────────────────────────────────────
function doGet(e) {
  const p = e.parameter || {};
  try {
    switch (p.action) {
      case "myStats":        return jsonResponse(getMyStats(p.employeeId, parseInt(p.month), parseInt(p.year)));
      case "todayStatus":    return jsonResponse(getTodayStatus(p.employeeId));
      case "todayOverview":  return jsonResponse(getTodayOverview());
      case "monthlySummary": return jsonResponse(getMonthlySummary(parseInt(p.month), parseInt(p.year)));
      case "employeeCalendar": return jsonResponse(getEmployeeCalendar(p.employeeId, parseInt(p.month), parseInt(p.year)));
      case "getAllEmployees": return jsonResponse(getAllEmployees());
      case "setup":          setupSheets(); return jsonResponse({ success: true, message: "Sheets initialized!" });
      default:               return jsonResponse({ success: false, message: "Unknown action: " + p.action });
    }
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

// ── POST Handler ──────────────────────────────────────────
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    switch (body.action) {
      case "login":           return jsonResponse(loginUser(body.username, body.password));
      case "markAttendance":  return jsonResponse(markAttendance(body.employeeId));
      default:                return jsonResponse({ success: false, message: "Unknown action" });
    }
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

// ════════════════════════════════════════════════════════
//  BUSINESS LOGIC
// ════════════════════════════════════════════════════════

// ── 1. Login ──────────────────────────────────────────────
function loginUser(username, password) {
  const sheet = getUsersSheet();
  const data  = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const [empId, name, uname, pass, role] = data[i];
    if (String(uname).trim() === String(username).trim() &&
        String(pass).trim()  === String(password).trim()) {
      return { success: true, user: { employeeId: empId, name, username: uname, role } };
    }
  }
  return { success: false, message: "Invalid username or password." };
}

// ── 2. Mark Attendance (Anti-Cheat: Server Date Only) ────
function markAttendance(employeeId) {
  const today   = todayIST();
  const sunday  = isSundayDate(today);
  const sheet   = getAttendanceSheet();
  const data    = sheet.getDataRange().getValues();

  // Find employee name
  const usrData = getUsersSheet().getDataRange().getValues();
  let empName   = employeeId;
  for (let i = 1; i < usrData.length; i++) {
    if (String(usrData[i][0]).trim() === String(employeeId).trim()) { empName = usrData[i][1]; break; }
  }

  // Check already marked today
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === today && String(data[i][1]).trim() === String(employeeId).trim()) {
      return { success: false, message: "Attendance already marked for today." };
    }
  }

  const loginTime = Utilities.formatDate(new Date(), "Asia/Kolkata", "hh:mm a");
  const status    = sunday ? "Sunday Work" : "Present";

  sheet.appendRow([today, employeeId, empName, loginTime, sunday ? "TRUE" : "FALSE", status]);

  return { success: true, isSunday: sunday, loginTime, message: sunday ? "Sunday Bonus marked!" : "Attendance marked!" };
}

// ── 3. Today's Status for one Employee ───────────────────
function getTodayStatus(employeeId) {
  const today = todayIST();
  const data  = getAttendanceSheet().getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === today && String(data[i][1]).trim() === String(employeeId).trim()) {
      return { markedToday: true, loginTime: data[i][3], status: data[i][5] };
    }
  }
  return { markedToday: false };
}

// ── 4. My Stats (for Employee Dashboard) ─────────────────
function getMyStats(employeeId, month, year) {
  const data    = getAttendanceSheet().getDataRange().getValues();
  const mm      = pad(month);
  const prefix  = `${year}-${mm}`;

  let present = 0, sundayBonus = 0;
  const calendarDays = [];

  for (let i = 1; i < data.length; i++) {
    const [date, empId, , loginTime, isSun, status] = data[i];
    if (!String(date).startsWith(prefix)) continue;
    if (String(empId).trim() !== String(employeeId).trim()) continue;
    if (status === "Present")     present++;
    if (status === "Sunday Work") { present++; sundayBonus++; }
    calendarDays.push({ date: String(date), status: String(status), loginTime: String(loginTime) });
  }

  const workingDays = getWorkingDaysInMonth(month, year);
  const leaves = Math.max(0, workingDays - present);

  return { present, leaves, sundayBonus, workingDays, calendarDays };
}

// ── 5. Today's Overview (for Admin) ──────────────────────
function getTodayOverview() {
  const today   = todayIST();
  const attData = getAttendanceSheet().getDataRange().getValues();
  const usrData = getUsersSheet().getDataRange().getValues();

  // All employees (role = employee)
  const allEmps = [];
  for (let i = 1; i < usrData.length; i++) {
    if (String(usrData[i][4]).toLowerCase() === "employee") {
      allEmps.push({ employeeId: String(usrData[i][0]), name: String(usrData[i][1]) });
    }
  }

  // Who marked today
  const presentIds = new Set();
  const presentList = [];
  let sundayWorkers = 0;

  for (let i = 1; i < attData.length; i++) {
    if (String(attData[i][0]) !== today) continue;
    const empId = String(attData[i][1]).trim();
    const name  = String(attData[i][2]);
    const time  = String(attData[i][3]);
    const stat  = String(attData[i][5]);
    presentIds.add(empId);
    presentList.push({ employeeId: empId, name, loginTime: time, status: stat });
    if (stat === "Sunday Work") sundayWorkers++;
  }

  const absentList = allEmps.filter(e => !presentIds.has(e.employeeId));

  return {
    total: allEmps.length,
    presentToday: presentList.length,
    absentToday: absentList.length,
    sundayWorkers,
    presentList,
    absentList,
  };
}

// ── 6. Monthly Summary (for Admin) ───────────────────────
function getMonthlySummary(month, year) {
  const prefix  = `${year}-${pad(month)}`;
  const attData = getAttendanceSheet().getDataRange().getValues();
  const usrData = getUsersSheet().getDataRange().getValues();
  const workingDays = getWorkingDaysInMonth(month, year);

  // Build map empId -> stats
  const empMap = {};
  for (let i = 1; i < usrData.length; i++) {
    if (String(usrData[i][4]).toLowerCase() !== "employee") continue;
    const id = String(usrData[i][0]);
    empMap[id] = { employeeId: id, name: String(usrData[i][1]), present: 0, sundayBonus: 0, workingDays };
  }

  for (let i = 1; i < attData.length; i++) {
    const [date, empId, , , , status] = attData[i];
    if (!String(date).startsWith(prefix)) continue;
    const id = String(empId).trim();
    if (!empMap[id]) continue;
    if (status === "Present")     empMap[id].present++;
    if (status === "Sunday Work") { empMap[id].present++; empMap[id].sundayBonus++; }
  }

  const employees = Object.values(empMap).map(e => ({
    ...e,
    leaves: Math.max(0, workingDays - e.present),
  }));

  return { month, year, workingDays, employees };
}

// ── 7. Employee Calendar (for Admin Profile Modal) ───────
function getEmployeeCalendar(employeeId, month, year) {
  return getMyStats(employeeId, month, year);
}

// ── 8. Get All Employees ──────────────────────────────────
function getAllEmployees() {
  const usrData = getUsersSheet().getDataRange().getValues();
  const employees = [];
  for (let i = 1; i < usrData.length; i++) {
    if (String(usrData[i][4]).toLowerCase() === "employee") {
      employees.push({ employeeId: String(usrData[i][0]), name: String(usrData[i][1]), username: String(usrData[i][2]) });
    }
  }
  return { employees };
}

// ── Utility: Working Days (Mon–Sat) in a Month ───────────
function getWorkingDaysInMonth(month, year) {
  const daysInMonth = new Date(year, month, 0).getDate();
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const day = new Date(year, month - 1, d).getDay();
    if (day !== 0) count++; // exclude Sundays
  }
  // Only count days up to today if current month
  const today = new Date();
  if (today.getFullYear() === year && today.getMonth() + 1 === month) {
    let todayCount = 0;
    for (let d = 1; d <= today.getDate(); d++) {
      if (new Date(year, month - 1, d).getDay() !== 0) todayCount++;
    }
    return todayCount;
  }
  return count;
}
