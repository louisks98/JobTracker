# Status History Design

Track status changes for job entries, providing a timeline view and audit trail.

## Data Model

New `StatusHistory` model in Prisma:

```prisma
model StatusHistory {
  id        String   @id @default(uuid())
  jobId     String
  status    Status
  changedAt DateTime @default(now())
  job       Job      @relation(fields: [jobId], references: [id], onDelete: Cascade)

  @@index([jobId, changedAt])
}
```

The `Job` model gets a `statusHistory StatusHistory[]` relation field.

Key decisions:
- `onDelete: Cascade` so history is cleaned up when a job is deleted
- Indexed by `(jobId, changedAt)` for fast timeline queries
- `changedAt` defaults to `now()`
- An initial entry is created when a job is first created

## API Changes

### POST `/api/jobs`

After creating a job, create the initial `StatusHistory` entry with the job's starting status. Use a Prisma nested create so both happen in one operation.

### PUT `/api/jobs/[id]`

Before updating, fetch the current job. If `body.status` differs from the current status, create a new `StatusHistory` entry alongside the update.

### PATCH `/api/jobs/[id]`

Same logic as PUT: if `body.status` is present and differs from the current value, create a `StatusHistory` entry.

### GET `/api/jobs`

Include `statusHistory` in the Prisma query using `include: { statusHistory: { orderBy: { changedAt: 'asc' } } }` so the timeline is returned with each job.

### GET `/api/jobs/[id]`

Same include as above.

No new API endpoints are needed.

## UI Changes

### JobTable

Add an expandable row section for status history (alongside the existing job description expand).

Each history entry displays:
- A `StatusBadge` for the status
- A formatted date (UTC, consistent with existing date display)

Timeline is ordered with most recent entry at the top.

## Migration Notes

- Run `npx prisma migrate dev` to create the `StatusHistory` table
- Existing jobs will have no history entries. This is acceptable since we cannot retroactively determine when past status changes occurred.
