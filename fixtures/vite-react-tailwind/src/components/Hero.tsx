import { Link } from "react-router-dom";
import Button from "./Button";

export default function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-24 pt-20 text-center">
      <span className="mb-6 inline-block rounded-full bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-700">
        New: real-time funnels
      </span>
      <h1 className="mx-auto max-w-3xl text-5xl font-extrabold tracking-tight text-slate-900">
        Understand your users, <span className="text-brand-600">without the noise</span>
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-lg text-slate-600">
        Acme Analytics turns raw events into clear answers. Privacy-first, one-line setup,
        dashboards your whole team actually reads.
      </p>
      <div className="mt-10 flex items-center justify-center gap-4">
        <Link to="/dashboard">
          <Button>Start free trial</Button>
        </Link>
        <Button variant="secondary">View live demo</Button>
      </div>
    </section>
  );
}
