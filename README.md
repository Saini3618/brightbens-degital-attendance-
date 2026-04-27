# Brightbens Digital — Attendance Management System

## 🚀 Complete Setup Guide (Step by Step)

---

## Step 1 — Create the Google Sheet

1. Go to [Google Sheets](https://sheets.google.com) and create a **new blank spreadsheet**.
2. Rename it: **"Brightbens Attendance"**
3. You do NOT need to add any headers — the script will do it automatically.

---

## Step 2 — Set Up Google Apps Script

1. In your Google Sheet, click: **Extensions → Apps Script**
2. Delete all existing code in the editor.
3. Open the file `gas/Code.gs` from this project.
4. **Copy the entire contents** and paste it into the Apps Script editor.
5. Click **Save** (💾 icon).

---

## Step 3 — Initialize the Sheets

1. In the Apps Script editor, select the function `setupSheets` from the dropdown.
2. Click **▶ Run**.
3. Grant permissions when prompted (click "Allow").
4. Check your Google Sheet — two new tabs should appear: **Attendance** and **Users**.

---

## Step 4 — Deploy as Web App

1. In Apps Script, click **Deploy → New Deployment**.
2. Click the ⚙️ gear icon next to "Select type" → choose **Web App**.
3. Fill in:
   - **Description**: `Brightbens Attendance API`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(required for the frontend to call it)*
4. Click **Deploy**.
5. **Copy the Web App URL** — it looks like:
   ```
   https://script.google.com/macros/s/XXXXXXXXXXXXXXXX/exec
   ```

---

## Step 5 — Connect Frontend to Backend

1. Open `src/api/sheets.js` in this project.
2. Replace `"YOUR_GAS_WEB_APP_URL_HERE"` with your copied URL:
   ```js
   export const GAS_URL = "https://script.google.com/macros/s/XXXXXX/exec";
   ```

---

## Step 6 — Run the App Locally

```bash
npm install
npm run dev
```

Open: **http://localhost:5173**

---

## 🔑 Default Login Credentials

| Role     | Username | Password          |
|----------|----------|-------------------|
| Admin    | admin    | brightbens@2024   |
| Employee | rahul    | pass123           |
| Employee | priya    | pass123           |

> ⚠️ **Change all passwords immediately** after setup by editing the Users sheet tab.

---

## 👤 Adding New Employees

1. Open your Google Sheet → **Users** tab.
2. Add a new row:

| EmployeeID | Name        | Username | Password | Role     |
|------------|-------------|----------|----------|----------|
| EMP006     | New Person  | newuser  | pass123  | employee |

---

## 📊 Google Sheet Structure

### Attendance Tab
| Date       | EmployeeID | EmployeeName | LoginTime | IsSunday | Status      |
|------------|------------|--------------|-----------|----------|-------------|
| 2025-04-25 | EMP001     | Rahul Sharma | 09:15 AM  | FALSE    | Present     |
| 2025-04-27 | EMP001     | Rahul Sharma | 10:02 AM  | TRUE     | Sunday Work |

### Users Tab
| EmployeeID | Name         | Username | Password | Role     |
|------------|--------------|----------|----------|----------|
| ADMIN001   | Admin        | admin    | ****     | admin    |
| EMP001     | Rahul Sharma | rahul    | ****     | employee |

---

## 🚀 Deploy to Web (Free Hosting)

### Netlify (Recommended)
```bash
npm run build
```
Then drag the `dist/` folder to [netlify.com/drop](https://app.netlify.com/drop)

### Vercel
```bash
npm install -g vercel
vercel --prod
```

---

## 🔒 Security Notes

- Passwords are stored as plain text in Google Sheets — suitable for internal company tools.
- For production security, consider hashing passwords with MD5 in Apps Script.
- The GAS Web App URL acts as your API endpoint — keep it private.

---

## 🌟 Features

- ✅ One-tap attendance marking (server date — no backdating possible)
- ✅ Sunday auto-detection + Sunday Bonus counter
- ✅ Employee personal dashboard with calendar
- ✅ Admin command center — live today's overview
- ✅ Monthly summary with attendance percentage
- ✅ Click any employee → see their calendar
- ✅ Export monthly report as CSV
- ✅ Mobile-first responsive design
- ✅ Premium dark theme UI

---

Built with ❤️ for **Brightbens Digital**
