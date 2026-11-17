// Key for the calendar day styles in streak-calendar-week and streak-calendar.
const items = [
  { label: "Posted", swatch: "bg-brand" },
  { label: "Missed", swatch: "bg-muted" },
  { label: "Today", swatch: "ring-1 ring-brand ring-inset" },
];

export function StreakLegend() {
  return (
    <ul className="flex items-center gap-3">
      {items.map(({ label, swatch }) => (
        <li
          key={label}
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <span className={`size-2.5 rounded-[0.2rem] ${swatch}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
