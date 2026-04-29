export default function Calendar({ month, year, attendanceDays, onDateClick }) {
  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const today = new Date();
  today.setHours(0,0,0,0);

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
          cellDate.setHours(0,0,0,0);
          
          const isToday = cellDate.getTime() === today.getTime();
          const isFuture = cellDate > today;
          const isSunday = cellDate.getDay() === 0;
          const status = dayMap[dateKey];

          let cls = "cal-day";
          let icon = "";

          if (status === "Present") {
            cls += " present";
            icon = "✓";
          } else if (status === "Sunday Work") {
            cls += " sun-work";
            icon = "🌟";
          } else if (status === "OFF_PENDING") {
            cls += " off-pending";
            icon = "⏳";
          } else if (status === "OFF_APPROVED") {
            cls += " off-approved";
            icon = "🏖️";
          } else if (isSunday) {
            cls += " sunday";
            icon = isFuture ? "" : "–";
          } else if (isFuture) {
            cls += " future clickable";
          } else {
            cls += " absent";
            icon = "✗";
          }

          if (isToday) cls += " today";
          if (onDateClick) cls += " clickable";

          return (
            <div 
              key={dateKey} 
              className={cls} 
              title={dateKey + (status ? ` — ${status}` : "")}
              onClick={() => onDateClick && onDateClick(dateKey)}
            >
              <span className="cal-day-num">{day}</span>
              <span className="cal-day-icon">{icon}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
