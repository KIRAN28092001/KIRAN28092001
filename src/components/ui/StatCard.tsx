import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Figure } from "./Figure";

// The KPI tile (`.card.kpi`). In a `.grid.g4` row the tiles read as one ledger strip.
const TAG = {
  default: "#b3a490",
  yellow: "#c99a06",
  red: "var(--red)",
  green: "var(--green)",
  blue: "var(--info)",
} as const;

export function StatCard({ label, value, href, accent = "default", hint }: { label: string; value: number | string; icon?: LucideIcon; href?: string; accent?: keyof typeof TAG; hint?: string }) {
  const body = (
    <>
      <div className="l"><span className="tag" style={{ background: TAG[accent] }} />{label}</div>
      <Figure v={String(value)} className={`v num${accent === "red" && Number(value) > 0 ? " bad" : ""}`} />
      {hint && <div className="s">{hint}</div>}
    </>
  );
  return href ? (
    <Link href={href} className="card kpi hero-src" aria-label={`${label}: ${value}`}>
      {body}
    </Link>
  ) : (
    <div className="card kpi">{body}</div>
  );
}
