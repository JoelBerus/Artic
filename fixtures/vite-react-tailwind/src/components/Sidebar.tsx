import { Link } from "react-router-dom";

const items = [
  { label: "Overview", icon: "📊", active: true },
  { label: "Funnels", icon: "🔻", active: false },
  { label: "Sessions", icon: "🖱️", active: false },
  { label: "Retention", icon: "🔁", active: false },
  { label: "Settings", icon: "⚙️", active: false },
];

export default function Sidebar() {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center border-b border-slate-200 px-5">
        <Link to="/" className="font-bold text-slate-900">
          Acme<span className="text-brand-600">Analytics</span>
        </Link>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {items.map((item) => (
          <a
            key={item.label}
            href="#"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
              item.active
                ? "bg-brand-50 text-brand-700"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span>{item.icon}</span>
            {item.label}
          </a>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
        Signed in as demo@acme.dev
      </div>
    </aside>
  );
}
