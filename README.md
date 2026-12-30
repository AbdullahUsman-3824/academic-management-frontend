# Academic Management System — Frontend

React single-page application for the Muhammadan Law College academic management platform. A
single codebase serves four portals with role-based routing:

- **Admin portal** — dashboard, academic setup (years, sessions, batches), students, faculty,
  course management, finance, system settings, users, and the one-time data initialization wizard.
- **Student portal** — profile, academic history, results, enrollment and finance views.
- **Faculty portal** — assigned courses, students and academic records.
- **Finance portal** — fee plans, fee records, vouchers, payments, scholarships and reports.

## Tech stack

- React 19 + TypeScript, built with Vite.
- React Router for portals and page routing.
- TanStack React Query for server state; Redux Toolkit for client application state.
- Axios HTTP client with cookie-based authentication (`withCredentials`).
- Material UI primitives and Tailwind, with shared admin-portal styles.

## Getting started

Requirements: Node.js 20+ and the backend API running (default `http://localhost:3000`).

```bash
npm install
npm run dev
```

Set the API base URL and the public Cloudflare Turnstile site key in `.env`:

```text
VITE_API_BASE_URL=http://localhost:3000
VITE_CLOUDFLARE_TURNSTILE_SITE_KEY=<site key>
```

## Scripts

- `npm run dev` — start the Vite dev server (default `http://localhost:5173`).
- `npm run build` — production build to `dist/`.
- `npm run preview` — preview the production build.
- `npm run lint` — ESLint for all JavaScript and TypeScript files.
- `npm run typecheck` — TypeScript type check.

## Docker

The image serves the built app on port 8080 with the security headers from `vercel.json`:

```bash
docker build --build-arg VITE_API_BASE_URL=<API URL> --build-arg VITE_CLOUDFLARE_TURNSTILE_SITE_KEY=<site key> -t academics-web .
```

## Structure

```text
src/
|-- api/            # Axios client and HTTP functions
|-- app/            # Providers, router and Redux store
|-- features/       # admin, student, faculty, finance, common portals
|-- hooks/          # Shared React Query hooks
|-- shared/         # Reusable components
|-- styles/         # Global and portal styles
```
