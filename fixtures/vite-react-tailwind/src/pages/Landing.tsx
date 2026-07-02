import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import FeatureCard from "../components/FeatureCard";
import Button from "../components/Button";

const features = [
  {
    icon: "⚡",
    title: "One-line setup",
    description: "Drop a script tag or install the SDK. Events start flowing in under a minute.",
  },
  {
    icon: "🔒",
    title: "Privacy-first",
    description: "No cookies, no fingerprinting. GDPR-ready by default, hosted where you choose.",
  },
  {
    icon: "📈",
    title: "Answers, not charts",
    description: "Funnels, retention, and revenue views designed to answer real product questions.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main>
        <Hero />
        <section id="features" className="mx-auto max-w-6xl px-6 pb-24">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">
            Everything you need, nothing you don't
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {features.map((f) => (
              <FeatureCard key={f.title} {...f} />
            ))}
          </div>
        </section>
        <section className="bg-brand-600">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 py-16 text-center">
            <h2 className="text-3xl font-bold text-white">Ready to see your data clearly?</h2>
            <Button variant="secondary">Start your 14-day trial</Button>
          </div>
        </section>
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-8 text-sm text-slate-500">
          <span>© 2026 Acme Analytics</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-slate-900">Privacy</a>
            <a href="#" className="hover:text-slate-900">Terms</a>
            <a href="#" className="hover:text-slate-900">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
