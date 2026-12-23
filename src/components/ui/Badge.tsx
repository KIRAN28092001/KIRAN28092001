// Status badges use the `.b` classes: each tone has its own pale background and always a text label.
const TONES = {
  green: "green",
  yellow: "amber",
  blue: "blue",
  orange: "amber",
  red: "red",
  gray: "gray",
  purple: "dark",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ tone = "gray", children, className, dot = true }: { tone?: Tone; children: React.ReactNode; className?: string; dot?: boolean }) {
  return <span className={`b ${TONES[tone]}${dot ? "" : " plain"}${className ? ` ${className}` : ""}`}>{children}</span>;
}
