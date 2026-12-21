import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: ReactNode;
}

export function StatCard({ label, value, sub }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
      <div className="text-xs text-[var(--muted-foreground)] font-medium">{label}</div>
      <div className="text-2xl font-bold mt-1.5 tabular-nums">{value}</div>
      {sub && <div className="text-xs text-[var(--muted-foreground)] mt-1">{sub}</div>}
    </div>
  );
}
