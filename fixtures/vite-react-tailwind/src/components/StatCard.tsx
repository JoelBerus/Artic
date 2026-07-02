interface StatCardProps {
  label: string;
  value: string;
  change: number;
}

export default function StatCard({ label, value, change }: StatCardProps) {
  const positive = change >= 0;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-slate-900">{value}</span>
        <span
          className={`text-sm font-semibold ${positive ? "text-emerald-600" : "text-rose-600"}`}
        >
          {positive ? "+" : ""}
          {change}%
        </span>
      </div>
    </div>
  );
}
