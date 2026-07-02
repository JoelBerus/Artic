# Fixture: vite-react-tailwind ("Acme Analytics")

The Phase 1 reference project for testing Artic end-to-end: a realistic **landing page + dashboard** built with Vite, React 18, Tailwind CSS 3, and React Router. It is intentionally *not* part of the pnpm workspace — it plays the role of an ordinary user project that Artic opens, instruments, and edits.

- `/` — marketing landing (navbar, hero, feature cards, CTA, footer)
- `/dashboard` — analytics dashboard (sidebar, stat cards, bar chart, activity table)

```bash
npm install
npm run dev   # http://localhost:5173
```

What it exercises: Vite detection, Babel instrumentation, Tailwind `className` write-back (including the custom `brand` palette from `tailwind.config.js`), repeated components (`StatCard`, `FeatureCard` render N times → "edit definition / create variant" flow), literal text editing, a computed `className` (`Sidebar` nav items) that must degrade safely, and an inline `style` (`RevenueChart` bar heights).
