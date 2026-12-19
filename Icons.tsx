const strokes: Record<string, string> = {
  Today: "M3 11 12 3l9 8v9h-6v-6H9v6H3z",
  Learn: "M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14",
  Cards: "M7 7h14v14H7z M3 16V3h13 M11 12h6 M11 16h4",
  Practice: "M3 4h18v13H11l-5 4v-4H3z M8 9h8 M8 12h5",
  Shop: "M4 9v12h16V9 M2 9l3-6h14l3 6q-2 4-5 0-2 4-5 0-3 4-5 0-3 4-5 0 M9 21v-6h6v6",
  "Bus stop":
    "M4 17V6q0-3 3-3h10q3 0 3 3v11q0 2-2 2H6q-2 0-2-2M4 12h16 M6 19v3 M18 19v3 M8 15h1 M15 15h1",
  Café: "M3 8h14v6q0 5-5 5H8q-5 0-5-5z M17 9h2q5 3 0 6h-2 M2 22h17 M7 3v2 M12 2v3",
  "Flat viewing": "M4 21V3h16v18 M9 21v-6h6v6 M8 7h1 M15 7h1 M8 11h1 M15 11h1",
  Interview: "M2 7h20v14H2z M8 7V3h8v4 M2 13h20 M12 12v3",
  "First shift": "M12 2a10 10 0 1 0 .1 0M12 6v6l4 3",
  Profile: "M12 3a4 4 0 1 0 .1 0 M4 21a8 8 0 0 1 16 0",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={strokes[name] ?? strokes.Practice} />
    </svg>
  );
}
export function interval(d: Date) {
  const seconds = Math.max(1, (d.getTime() - Date.now()) / 1000);
  return seconds < 3600
    ? Math.max(1, Math.round(seconds / 60)) + " min"
    : seconds < 86400
      ? Math.round(seconds / 3600) + " hr"
      : Math.round(seconds / 86400) + " d";
}
