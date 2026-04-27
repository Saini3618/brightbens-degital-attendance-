export default function Calendar({ month, year, attendanceDays }) {
  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const today = new Date();

  // Build a map: "YYYY-MM-DD" -> status
  const dayMap = {};
  (attendanceDays || []).forEach(d => { dayMap[d.date] = d.status; });

  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells = [];
  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) cells.push(null);
  // Day cells
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const pad = n => String(n).padStart(2, "0");

  return (
    <div className="calendar-wrap">
      <div className="cal-grid">
        {DAYS.map(d => (
          <div key={d} className="cal-day-label">{d}</div>
        ))}
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} className="cal-day empty" />;

          const dateKey = `${year}-${pad(month)}-${pad(day)}`;
          const cellDate = new Date(year, month - 1, day);
          const isToday = cellDate.toDateString() === today.toDateString();
          const isFuture = cellDate > today;
          const isSunday = cellDate.getDay() === 0;
          const status = dayMap[dateKey];

          let cls = "cal-day";
          if (isFuture) cls += " future";
          else if (status === "Present") cls += " present";
          else if (status === "Sunday Work") cls += " sun-work";
          else if (isSunday) cls += " sunday";
          else if (!isFuture) cls += " absent";
          if (isToday) cls += " today";

          const icon = status === "Sunday Work" ? "🌟"
            : status === "Present" ? "✓"
            : isSunday && !isFuture ? "–"
            : isFuture ? "" : "✗";

          return (
            <div key={dateKey} className={cls} title={dateKey + (status ? ` — ${status}` : "")}>
              <span style={{ fontSize: ".75rem", fontWeight: 700 }}>{day}</span>
              <span style={{ fontSize: ".6rem", lineHeight: 1 }}>{icon}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
