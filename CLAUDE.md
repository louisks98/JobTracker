# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server:** `npm run dev` (Next.js with hot reload on http://localhost:3000)
- **Build:** `npm run build`
- **Lint:** `npm run lint` (ESLint with Next.js core-web-vitals + TypeScript rules)
- **Tests (watch):** `npm test`
- **Tests (single run):** `npm run test:run`
- **Run single test:** `npx vitest run src/app/api/jobs/route.test.ts`
- **DB migrations:** `npx prisma migrate dev`
- **Generate Prisma client:** `npx prisma generate`

## Architecture

Next.js 16 app (App Router) with PostgreSQL via Prisma ORM. Single-page client-side app that talks to API routes.

### Data flow

`page.tsx` (client component) -> `fetch(/api/jobs)` -> API route handlers -> Prisma -> PostgreSQL

### API routes

- `src/app/api/jobs/route.ts` — `GET` (list with filters) and `POST` (create)
- `src/app/api/jobs/[id]/route.ts` — `GET`, `PUT`, `PATCH`, `DELETE` for individual jobs

All API responses follow `ApiResponse<T>` shape: `{ success, data?, error?, details? }` (defined in `src/lib/types.ts`).

### Database

- Prisma schema at `prisma/schema.prisma` with two models: `Job` and `StatusHistory`
- `StatusHistory` entries are created automatically when job status changes (in PUT/PATCH handlers) and on job creation
- DB connection uses `@prisma/adapter-pg` (node-postgres Pool adapter) with singleton pattern in `src/lib/db.ts`
- Enums: `Status` (contacted, applied, first_contact, interview, technical_interview, offer, accepted, rejected) and `Source` (self_applied, recruiter, cold_outreach)

### Frontend

- `src/app/page.tsx` — main page, manages all state (jobs list, filters, form visibility)
- Components: `JobTable`, `JobForm`, `StatusBadge`, `SourceBadge` in `src/components/`
- CSS Modules for styling (`.module.css` files colocated with components)
- Status/source options defined in `src/lib/types.ts` as const arrays — single source of truth for both display and type definitions

### Testing

- Vitest with `vitest-mock-extended` for Prisma mocking
- `src/__mocks__/db.ts` — auto-mocks Prisma client, registered as setup file in vitest config
- `src/__mocks__/helpers.ts` — test utilities (`createRequest`, `createMockJob`)
- Tests are colocated with route files (`route.test.ts` next to `route.ts`)
- Path alias `@/` maps to `src/`
