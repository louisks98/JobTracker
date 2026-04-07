# Status History Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Track status changes for job entries with a timeline view and audit trail, displayed as an expandable row in the job table.

**Architecture:** New `StatusHistory` Prisma model linked to `Job` via one-to-many relation. Status history entries are created as side effects during job creation and status updates. The timeline is fetched alongside jobs via Prisma `include` and rendered in an expandable row.

**Tech Stack:** Prisma (PostgreSQL), Next.js API routes, React, Vitest

---

### Task 1: Add StatusHistory model to Prisma schema

**Files:**
- Modify: `prisma/schema.prisma`

**Step 1: Update the schema**

Add `technical_interview` to the `Status` enum (if not already there), add the `StatusHistory` model, and add the relation field to `Job`:

```prisma
enum Status {
  contacted
  applied
  first_contact
  interview
  technical_interview
  offer
  accepted
  rejected
}

model Job {
  id             String   @id @default(uuid())
  jobRole        String
  company        String
  dateApplied    DateTime
  status         Status   @default(applied)
  source         Source   @default(self_applied)
  agency         String?
  jobDescription String?
  jobLink        String?
  contactName    String?
  contactEmail   String?
  contactPhone   String?
  notes          String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  statusHistory  StatusHistory[]
}

model StatusHistory {
  id        String   @id @default(uuid())
  jobId     String
  status    Status
  changedAt DateTime @default(now())
  job       Job      @relation(fields: [jobId], references: [id], onDelete: Cascade)

  @@index([jobId, changedAt])
}
```

**Step 2: Run the migration**

Run: `npx prisma migrate dev --name add-status-history`

**Step 3: Commit**

```bash
git add prisma/
git commit -m "feat: add StatusHistory model and technical_interview status"
```

---

### Task 2: Write backfill script for existing jobs

**Files:**
- Create: `prisma/backfill-status-history.ts`

**Step 1: Write the backfill script**

```typescript
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function backfill() {
  const jobs = await prisma.job.findMany();
  console.log(`Found ${jobs.length} jobs to backfill`);

  for (const job of jobs) {
    const entries = [];

    // Always create an initial "applied" entry at createdAt
    entries.push({
      jobId: job.id,
      status: 'applied' as const,
      changedAt: job.createdAt,
    });

    // If current status differs from applied, add a second entry at updatedAt
    if (job.status !== 'applied') {
      entries.push({
        jobId: job.id,
        status: job.status,
        changedAt: job.updatedAt,
      });
    }

    await prisma.statusHistory.createMany({ data: entries });
    console.log(`  ${job.company} - ${job.jobRole}: ${entries.length} entries`);
  }

  console.log('Backfill complete');
  await prisma.$disconnect();
  await pool.end();
}

backfill().catch(console.error);
```

**Step 2: Run the backfill**

Run: `npx tsx prisma/backfill-status-history.ts`
Expected: One log line per job, then "Backfill complete"

**Step 3: Commit**

```bash
git add prisma/backfill-status-history.ts
git commit -m "feat: add backfill script for status history"
```

---

### Task 3: Update mock helpers for tests

**Files:**
- Modify: `src/__mocks__/helpers.ts`

**Step 1: Add createMockStatusHistory helper**

Add this function after `createMockJob`:

```typescript
import { Job, Status, Source, StatusHistory } from '@prisma/client'

export function createMockStatusHistory(overrides: Partial<StatusHistory> = {}): StatusHistory {
  return {
    id: 'history-uuid-123',
    jobId: 'test-uuid-123',
    status: 'applied' as Status,
    changedAt: new Date('2026-01-01'),
    ...overrides,
  }
}
```

Also update the `StatusHistory` import in the existing `@prisma/client` import line.

**Step 2: Commit**

```bash
git add src/__mocks__/helpers.ts
git commit -m "test: add createMockStatusHistory helper"
```

---

### Task 4: Update GET /api/jobs to include statusHistory

**Files:**
- Test: `src/app/api/jobs/route.test.ts`
- Modify: `src/app/api/jobs/route.ts`

**Step 1: Write the failing test**

Add to the `GET /api/jobs` describe block in `route.test.ts`:

```typescript
it('includes statusHistory with jobs', async () => {
  const mockJobs = [
    createMockJob({ id: '1', company: 'Acme' }),
  ]
  prismaMock.job.findMany.mockResolvedValue(mockJobs)

  const request = createRequest('http://localhost/api/jobs')
  const response = await GET(request)

  expect(prismaMock.job.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      include: {
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
    })
  )
})
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/api/jobs/route.test.ts`
Expected: FAIL — findMany called without `include`

**Step 3: Update route to include statusHistory**

In `src/app/api/jobs/route.ts`, update the `findMany` call in `GET`:

```typescript
const jobs = await prisma.job.findMany({
  where,
  orderBy: { dateApplied: 'desc' },
  include: {
    statusHistory: { orderBy: { changedAt: 'asc' } },
  },
});
```

**Step 4: Run test to verify it passes**

Run: `npx vitest run src/app/api/jobs/route.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/api/jobs/route.ts src/app/api/jobs/route.test.ts
git commit -m "feat: include statusHistory in GET /api/jobs response"
```

---

### Task 5: Update GET /api/jobs/[id] to include statusHistory

**Files:**
- Test: `src/app/api/jobs/[id]/route.test.ts`
- Modify: `src/app/api/jobs/[id]/route.ts`

**Step 1: Write the failing test**

Add to the `GET /api/jobs/[id]` describe block:

```typescript
it('includes statusHistory with job', async () => {
  const mockJob = createMockJob({ id: 'test-id' })
  prismaMock.job.findUnique.mockResolvedValue(mockJob)

  const request = createRequest('http://localhost/api/jobs/test-id')
  await GET(request, createParams('test-id'))

  expect(prismaMock.job.findUnique).toHaveBeenCalledWith({
    where: { id: 'test-id' },
    include: {
      statusHistory: { orderBy: { changedAt: 'asc' } },
    },
  })
})
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`
Expected: FAIL

**Step 3: Update route**

In `src/app/api/jobs/[id]/route.ts`, update the `findUnique` call in `GET`:

```typescript
const job = await prisma.job.findUnique({
  where: { id },
  include: {
    statusHistory: { orderBy: { changedAt: 'asc' } },
  },
});
```

**Step 4: Run test to verify it passes**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/api/jobs/[id]/route.ts src/app/api/jobs/[id]/route.test.ts
git commit -m "feat: include statusHistory in GET /api/jobs/[id] response"
```

---

### Task 6: Update POST /api/jobs to create initial status history entry

**Files:**
- Test: `src/app/api/jobs/route.test.ts`
- Modify: `src/app/api/jobs/route.ts`

**Step 1: Write the failing test**

Add to the `POST /api/jobs` describe block:

```typescript
it('creates initial status history entry with job', async () => {
  const mockJob = createMockJob()
  prismaMock.job.create.mockResolvedValue(mockJob)

  const request = createRequest('http://localhost/api/jobs', {
    method: 'POST',
    body: {
      jobRole: 'Software Engineer',
      company: 'Acme Corp',
      dateApplied: '2026-01-01',
      status: 'applied',
    },
  })
  await POST(request)

  expect(prismaMock.job.create).toHaveBeenCalledWith({
    data: expect.objectContaining({
      statusHistory: {
        create: { status: 'applied' },
      },
    }),
  })
})
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/api/jobs/route.test.ts`
Expected: FAIL

**Step 3: Update POST handler**

In `src/app/api/jobs/route.ts`, add the nested `statusHistory` create to the `prisma.job.create` call:

```typescript
const job = await prisma.job.create({
  data: {
    jobRole: body.jobRole,
    company: body.company,
    dateApplied: new Date(body.dateApplied),
    status: body.status || 'applied',
    source: body.source || 'self_applied',
    agency: body.agency || null,
    jobDescription: body.jobDescription || null,
    jobLink: body.jobLink || null,
    contactName: body.contactName || null,
    contactEmail: body.contactEmail || null,
    contactPhone: body.contactPhone || null,
    notes: body.notes || null,
    statusHistory: {
      create: { status: body.status || 'applied' },
    },
  },
});
```

**Step 4: Run test to verify it passes**

Run: `npx vitest run src/app/api/jobs/route.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/api/jobs/route.ts src/app/api/jobs/route.test.ts
git commit -m "feat: create initial status history on job creation"
```

---

### Task 7: Update PUT /api/jobs/[id] to record status changes

**Files:**
- Test: `src/app/api/jobs/[id]/route.test.ts`
- Modify: `src/app/api/jobs/[id]/route.ts`

**Step 1: Write the failing tests**

Add to the `PUT /api/jobs/[id]` describe block:

```typescript
it('creates status history entry when status changes', async () => {
  const existingJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
  const updatedJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
  prismaMock.job.findUnique.mockResolvedValue(existingJob)
  prismaMock.job.update.mockResolvedValue(updatedJob)

  const request = createRequest('http://localhost/api/jobs/test-id', {
    method: 'PUT',
    body: {
      jobRole: 'Senior Engineer',
      company: 'Updated Corp',
      dateApplied: '2026-01-15',
      status: 'interview',
    },
  })
  await PUT(request, createParams('test-id'))

  expect(prismaMock.job.update).toHaveBeenCalledWith({
    where: { id: 'test-id' },
    data: expect.objectContaining({
      status: 'interview',
      statusHistory: {
        create: { status: 'interview' },
      },
    }),
  })
})

it('does not create status history entry when status unchanged', async () => {
  const existingJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
  const updatedJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
  prismaMock.job.findUnique.mockResolvedValue(existingJob)
  prismaMock.job.update.mockResolvedValue(updatedJob)

  const request = createRequest('http://localhost/api/jobs/test-id', {
    method: 'PUT',
    body: {
      jobRole: 'Senior Engineer',
      company: 'Updated Corp',
      dateApplied: '2026-01-15',
      status: 'applied',
    },
  })
  await PUT(request, createParams('test-id'))

  expect(prismaMock.job.update).toHaveBeenCalledWith({
    where: { id: 'test-id' },
    data: expect.not.objectContaining({
      statusHistory: expect.anything(),
    }),
  })
})
```

Import `Status` from `@prisma/client` at the top of the test file.

**Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`
Expected: FAIL

**Step 3: Update PUT handler**

In `src/app/api/jobs/[id]/route.ts`, fetch the current job before updating and conditionally add status history:

```typescript
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const errors: Record<string, string> = {};
    if (!body.jobRole) errors.jobRole = 'Required';
    if (!body.company) errors.company = 'Required';
    if (!body.dateApplied) errors.dateApplied = 'Required';

    const validSources = ['self_applied', 'recruiter', 'cold_outreach'];
    if (body.source && !validSources.includes(body.source)) {
      errors.source = 'Invalid source value';
    }

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    // Check if status is changing
    const existingJob = await prisma.job.findUnique({ where: { id } });
    const statusChanged = existingJob && body.status && existingJob.status !== body.status;

    const data: any = {
      jobRole: body.jobRole,
      company: body.company,
      dateApplied: new Date(body.dateApplied),
      status: body.status,
      source: body.source || 'self_applied',
      agency: body.agency || null,
      jobDescription: body.jobDescription || null,
      jobLink: body.jobLink || null,
      contactName: body.contactName || null,
      contactEmail: body.contactEmail || null,
      contactPhone: body.contactPhone || null,
      notes: body.notes || null,
    };

    if (statusChanged) {
      data.statusHistory = {
        create: { status: body.status },
      };
    }

    const job = await prisma.job.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to update job' },
      { status: 500 }
    );
  }
}
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/api/jobs/[id]/route.ts src/app/api/jobs/[id]/route.test.ts
git commit -m "feat: record status history on PUT when status changes"
```

---

### Task 8: Update PATCH /api/jobs/[id] to record status changes

**Files:**
- Test: `src/app/api/jobs/[id]/route.test.ts`
- Modify: `src/app/api/jobs/[id]/route.ts`

**Step 1: Write the failing tests**

Add to the `PATCH /api/jobs/[id]` describe block:

```typescript
it('creates status history entry when status changes', async () => {
  const existingJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
  const updatedJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
  prismaMock.job.findUnique.mockResolvedValue(existingJob)
  prismaMock.job.update.mockResolvedValue(updatedJob)

  const request = createRequest('http://localhost/api/jobs/test-id', {
    method: 'PATCH',
    body: { status: 'interview' },
  })
  await PATCH(request, createParams('test-id'))

  expect(prismaMock.job.update).toHaveBeenCalledWith({
    where: { id: 'test-id' },
    data: expect.objectContaining({
      status: 'interview',
      statusHistory: {
        create: { status: 'interview' },
      },
    }),
  })
})

it('does not create status history when status unchanged', async () => {
  const existingJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
  const updatedJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
  prismaMock.job.findUnique.mockResolvedValue(existingJob)
  prismaMock.job.update.mockResolvedValue(updatedJob)

  const request = createRequest('http://localhost/api/jobs/test-id', {
    method: 'PATCH',
    body: { status: 'interview' },
  })
  await PATCH(request, createParams('test-id'))

  expect(prismaMock.job.update).toHaveBeenCalledWith({
    where: { id: 'test-id' },
    data: expect.not.objectContaining({
      statusHistory: expect.anything(),
    }),
  })
})

it('does not create status history when status not in body', async () => {
  const mockJob = createMockJob({ id: 'test-id', notes: 'Updated notes' })
  prismaMock.job.update.mockResolvedValue(mockJob)

  const request = createRequest('http://localhost/api/jobs/test-id', {
    method: 'PATCH',
    body: { notes: 'Updated notes' },
  })
  await PATCH(request, createParams('test-id'))

  expect(prismaMock.job.findUnique).not.toHaveBeenCalled()
  expect(prismaMock.job.update).toHaveBeenCalledWith({
    where: { id: 'test-id' },
    data: expect.not.objectContaining({
      statusHistory: expect.anything(),
    }),
  })
})
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`
Expected: FAIL

**Step 3: Update PATCH handler**

```typescript
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const data: any = {};
    if (body.status) data.status = body.status;
    if (body.jobRole) data.jobRole = body.jobRole;
    if (body.company) data.company = body.company;
    if (body.dateApplied) data.dateApplied = new Date(body.dateApplied);
    if (body.jobLink !== undefined) data.jobLink = body.jobLink || null;
    if (body.contactName !== undefined) data.contactName = body.contactName || null;
    if (body.contactEmail !== undefined) data.contactEmail = body.contactEmail || null;
    if (body.contactPhone !== undefined) data.contactPhone = body.contactPhone || null;
    if (body.notes !== undefined) data.notes = body.notes || null;
    if (body.source) data.source = body.source;
    if (body.agency !== undefined) data.agency = body.agency || null;
    if (body.jobDescription !== undefined) data.jobDescription = body.jobDescription || null;

    // Check if status is changing
    if (body.status) {
      const existingJob = await prisma.job.findUnique({ where: { id } });
      if (existingJob && existingJob.status !== body.status) {
        data.statusHistory = {
          create: { status: body.status },
        };
      }
    }

    const job = await prisma.job.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to update job' },
      { status: 500 }
    );
  }
}
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/api/jobs/[id]/route.ts src/app/api/jobs/[id]/route.test.ts
git commit -m "feat: record status history on PATCH when status changes"
```

---

### Task 9: Add status history timeline to JobTable UI

**Files:**
- Modify: `src/components/JobTable.tsx`
- Modify: `src/components/JobTable.module.css`

**Step 1: Update JobTable to accept and display status history**

In `src/components/JobTable.tsx`, update the component to show status history in the expandable row. The expand button should always be visible (every job has history or a description). The expanded area shows both job description (if present) and status history timeline.

Replace the expand button condition from `{job.jobDescription && (` to always show it (since every new job will have status history). Update the expanded row to include the timeline:

```tsx
// At the top, add the StatusHistory type
interface StatusHistoryEntry {
  id: string;
  status: string;
  changedAt: string;
}

// Update the Job type used — the jobs prop will now include statusHistory
// We extend the Job type inline:
interface JobWithHistory extends Job {
  statusHistory?: StatusHistoryEntry[];
}

interface JobTableProps {
  jobs: JobWithHistory[];
  onEdit: (job: JobWithHistory) => void;
  onDelete: (id: string) => void;
}
```

Update the expand button to always show (remove the `job.jobDescription &&` condition):

```tsx
<button
  className={`${styles.expandBtn} ${isExpanded ? styles.expanded : ''}`}
  onClick={(e) => toggleExpand(job.id, e)}
  title={isExpanded ? 'Collapse' : 'Expand details'}
>
  &#9654;
</button>
```

Update the expanded row section:

```tsx
{isExpanded && (
  <tr className={styles.expandedRow}>
    <td colSpan={columnCount} className={styles.expandedContent}>
      {job.jobDescription && (
        <div className={styles.jobDescription}>
          <strong>Job Description</strong>
          <p>{job.jobDescription}</p>
        </div>
      )}
      {job.statusHistory && job.statusHistory.length > 0 && (
        <div className={styles.statusTimeline}>
          <strong>Status History</strong>
          <div className={styles.timelineEntries}>
            {[...job.statusHistory].reverse().map((entry) => (
              <div key={entry.id} className={styles.timelineEntry}>
                <StatusBadge status={entry.status as StatusValue} />
                <span className={styles.timelineDate}>
                  {formatDate(new Date(entry.changedAt))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </td>
  </tr>
)}
```

**Step 2: Add CSS for the status timeline**

Add to `src/components/JobTable.module.css`:

```css
.statusTimeline {
  background: #f9fafb;
  border-radius: 6px;
  padding: 16px;
  font-size: 13px;
  color: #374151;
  margin-top: 8px;
}

.statusTimeline strong {
  display: block;
  margin-bottom: 12px;
  color: #6b7280;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.timelineEntries {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.timelineEntry {
  display: flex;
  align-items: center;
  gap: 12px;
}

.timelineDate {
  color: #6b7280;
  font-size: 13px;
}
```

**Step 3: Commit**

```bash
git add src/components/JobTable.tsx src/components/JobTable.module.css
git commit -m "feat: add status history timeline to expandable job rows"
```

---

### Task 10: Run all tests and verify

**Step 1: Run the full test suite**

Run: `npx vitest run`
Expected: All tests pass

**Step 2: Fix any failing tests**

Existing tests that assert exact Prisma call shapes (e.g. `findMany` without `include`) will need updating to match the new `include` parameter. Update these assertions to use `expect.objectContaining` or add the `include` field.

**Step 3: Commit any test fixes**

```bash
git add -A
git commit -m "fix: update test assertions for statusHistory include"
```
