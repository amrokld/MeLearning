import {
  House,
  Hotel,
  Utensils,
  FileText,
  BookOpen,
  Layers,
  MessagesSquare,
  Store,
  Bus,
  Coffee,
  Building,
  BriefcaseBusiness,
  Clock,
  CircleUserRound,
  BookMarked,
  Headphones,
  GraduationCap,
  Puzzle,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
const icons: Record<string, LucideIcon> = {
  Today: House,
  "Hotel reception": Hotel,
  "Lunch break": Utensils,
  "Job application": FileText,
  Learn: BookOpen,
  Cards: Layers,
  Practice: MessagesSquare,
  Shop: Store,
  "Bus stop": Bus,
  Café: Coffee,
  "Flat viewing": Building,
  Interview: BriefcaseBusiness,
  "First shift": Clock,
  Profile: CircleUserRound,
  "/grammar": GraduationCap,
  "/vocabulary": BookMarked,
  "/shop": Store,
  "/listen": Headphones,
  "/lab": Puzzle,
  "/privacy": ShieldCheck,
  "/profile": CircleUserRound,
  "/today": House,
};
export function Icon({ name }: { name: string }) {
  const Glyph = icons[name] ?? MessagesSquare;
  return <Glyph aria-hidden="true" size={22} strokeWidth={1.85} />;
}
export function interval(d: Date) {
  const seconds = Math.max(1, (d.getTime() - Date.now()) / 1000);
  return seconds < 3600
    ? Math.max(1, Math.round(seconds / 60)) + " min"
    : seconds < 86400
      ? Math.round(seconds / 3600) + " hr"
      : Math.round(seconds / 86400) + " d";
}
