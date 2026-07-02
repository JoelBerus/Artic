import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import RevenueChart from "../components/RevenueChart";
import ActivityTable from "../components/ActivityTable";
import Button from "../components/Button";

const stats = [
  { label: "Active users", value: "12,438", change: 8.2 },
  { label: "MRR", value: "$91.4k", change: 12.5 },
  { label: "Conversion rate", value: "3.9%", change: -0.4 },
  { label: "Avg. session", value: "4m 12s", change: 2.1 },
];

export default function Dashboard() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <h1 className="text-lg font-semibold text-slate-900">Overview</h1>
          <div className="flex items-center gap-3">
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
              <option>Last 30 days</option>
              <option>Last 7 days</option>
              <option>Last 24 hours</option>
            </select>
            <Button>Export report</Button>
          </div>
        </header>
        <main className="space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s) => (
              <StatCard key={s.label} {...s} />
            ))}
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <RevenueChart />
            <ActivityTable />
          </div>
        </main>
      </div>
    </div>
  );
}
