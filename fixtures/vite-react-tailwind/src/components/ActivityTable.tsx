const rows = [
  { user: "maria@loop.io", event: "Upgraded to Pro", time: "2 min ago", status: "success" },
  { user: "dev@northwind.co", event: "Created project", time: "14 min ago", status: "success" },
  { user: "sam@quill.app", event: "Payment failed", time: "32 min ago", status: "error" },
  { user: "ana@vertex.dev", event: "Invited teammate", time: "1 h ago", status: "success" },
  { user: "lee@parallel.so", event: "Trial expiring", time: "3 h ago", status: "warning" },
];

const badge: Record<string, string> = {
  success: "bg-emerald-50 text-emerald-700",
  error: "bg-rose-50 text-rose-700",
  warning: "bg-amber-50 text-amber-700",
};

export default function ActivityTable() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <h3 className="text-sm font-semibold text-slate-900">Recent activity</h3>
      </div>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
            <th className="px-5 py-3 font-medium">User</th>
            <th className="px-5 py-3 font-medium">Event</th>
            <th className="px-5 py-3 font-medium">When</th>
            <th className="px-5 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.user + row.time} className="border-b border-slate-50 last:border-0">
              <td className="px-5 py-3 font-medium text-slate-900">{row.user}</td>
              <td className="px-5 py-3 text-slate-600">{row.event}</td>
              <td className="px-5 py-3 text-slate-500">{row.time}</td>
              <td className="px-5 py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge[row.status]}`}>
                  {row.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
