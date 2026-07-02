const data = [
  { month: "Jan", value: 42 },
  { month: "Feb", value: 55 },
  { month: "Mar", value: 49 },
  { month: "Apr", value: 68 },
  { month: "May", value: 74 },
  { month: "Jun", value: 91 },
];

export default function RevenueChart() {
  const max = Math.max(...data.map((d) => d.value));
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Monthly recurring revenue</h3>
      <p className="text-xs text-slate-500">Last 6 months, in thousands USD</p>
      <div className="mt-6 flex h-40 items-end gap-3">
        {data.map((d) => (
          <div key={d.month} className="flex flex-1 flex-col items-center gap-2">
            <div
              className="w-full rounded-t-md bg-brand-500 transition-colors hover:bg-brand-600"
              style={{ height: `${(d.value / max) * 100}%` }}
              title={`$${d.value}k`}
            />
            <span className="text-xs font-medium text-slate-500">{d.month}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
