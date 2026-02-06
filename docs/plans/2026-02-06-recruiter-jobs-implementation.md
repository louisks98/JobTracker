# Recruiter Jobs & Job Descriptions Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add source tracking (self-applied, recruiter, cold outreach), agency field, job description text, and "contacted" status to the Job model and API.

**Architecture:** Extend the existing Prisma schema with a `Source` enum and three new fields. Update all API route handlers to accept/filter/return the new fields. Follow TDD — write failing tests first, then implement.

**Tech Stack:** Prisma (schema + migration), Next.js API routes, Vitest (mocked Prisma tests)

---

### Task 1: Update Prisma Schema

**Files:**
- Modify: `prisma/schema.prisma`

**Step 1: Add Source enum and new fields to schema**

Add the `Source` enum and update the `Job` model and `Status` enum in `prisma/schema.prisma`. The full file should become:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
}

enum Status {
  contacted
  applied
  first_contact
  interview
  offer
  accepted
  rejected
}

enum Source {
  self_applied
  recruiter
  cold_outreach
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
}
```

**Step 2: Generate Prisma migration**

Run: `npx prisma migrate dev --name add-source-and-job-description`

Expected: Migration created successfully. Existing rows get `source = self_applied` by default.

**Step 3: Verify Prisma client is regenerated**

Run: `npx prisma generate`

Expected: Prisma Client generated successfully. `Source` enum and new fields available in TypeScript types.

**Step 4: Commit**

```bash
git add prisma/
git commit -m "feat: add Source enum, agency, jobDescription, contacted status to schema"
```

---

### Task 2: Update test helpers

**Files:**
- Modify: `src/__mocks__/helpers.ts`

**Step 1: Add new fields to createMockJob**

Update `createMockJob` in `src/__mocks__/helpers.ts` to include the new fields with defaults. The function should become:

```typescript
export function createMockJob(overrides: Partial<Job> = {}): Job {
  return {
    id: 'test-uuid-123',
    jobRole: 'Software Engineer',
    company: 'Acme Corp',
    dateApplied: new Date('2026-01-01'),
    status: 'applied' as Status,
    source: 'self_applied' as Source,
    agency: null,
    jobDescription: null,
    jobLink: null,
    contactName: null,
    contactEmail: null,
    contactPhone: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}
```

Also update the import at the top of the file to include `Source`:

```typescript
import { Job, Status, Source } from '@prisma/client'
```

**Step 2: Run existing tests to verify nothing broke**

Run: `npx vitest run`

Expected: All 20 existing tests pass. The new default fields don't break existing mock objects.

**Step 3: Commit**

```bash
git add src/__mocks__/helpers.ts
git commit -m "test: add source, agency, jobDescription to mock helper"
```

---

### Task 3: Update shared types

**Files:**
- Modify: `src/lib/types.ts`

**Step 1: Add contacted status and source options to types**

Update `src/lib/types.ts`. Add `contacted` to `STATUS_OPTIONS`, add `SOURCE_OPTIONS`, and add new fields to `JobFormData`:

```typescript
export const STATUS_OPTIONS = [
  { value: 'contacted', label: 'Contacted', color: '#06b6d4' },
  { value: 'applied', label: 'Applied', color: '#3b82f6' },
  { value: 'first_contact', label: 'First Contact', color: '#8b5cf6' },
  { value: 'interview', label: 'Interview', color: '#eab308' },
  { value: 'offer', label: 'Offer', color: '#f97316' },
  { value: 'accepted', label: 'Accepted', color: '#22c55e' },
  { value: 'rejected', label: 'Rejected', color: '#ef4444' },
] as const;

export type StatusValue = typeof STATUS_OPTIONS[number]['value'];

export const SOURCE_OPTIONS = [
  { value: 'self_applied', label: 'Self Applied' },
  { value: 'recruiter', label: 'Recruiter' },
  { value: 'cold_outreach', label: 'Cold Outreach' },
] as const;

export type SourceValue = typeof SOURCE_OPTIONS[number]['value'];

export interface JobFormData {
  jobRole: string;
  company: string;
  dateApplied: string;
  status: StatusValue;
  source?: SourceValue;
  agency?: string;
  jobDescription?: string;
  jobLink?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: Record<string, string>;
}
```

**Step 2: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat: add Source types and contacted status to shared types"
```

---

### Task 4: POST /api/jobs — write failing tests for new fields

**Files:**
- Modify: `src/app/api/jobs/route.test.ts`

**Step 1: Write test for creating a job with source: recruiter**

Add this test inside the existing `describe('POST /api/jobs', ...)` block at the end:

```typescript
  it('creates job with recruiter source, agency, and jobDescription', async () => {
    const mockJob = createMockJob({
      source: 'recruiter' as any,
      agency: 'TechStaff Inc',
      jobDescription: 'Senior React developer needed',
    })
    prismaMock.job.create.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
        status: 'contacted',
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Senior React developer needed',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(201)
    expect(data.success).toBe(true)
    expect(prismaMock.job.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Senior React developer needed',
      }),
    })
  })
```

**Step 2: Write test for default source when omitted**

Add this test in the same block:

```typescript
  it('defaults source to self_applied when omitted', async () => {
    const mockJob = createMockJob()
    prismaMock.job.create.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
      },
    })
    const response = await POST(request)

    expect(response.status).toBe(201)
    expect(prismaMock.job.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        source: 'self_applied',
      }),
    })
  })
```

**Step 3: Run tests to verify they fail**

Run: `npx vitest run src/app/api/jobs/route.test.ts`

Expected: The two new tests FAIL because the route handler doesn't pass `source`, `agency`, or `jobDescription` to Prisma yet.

**Step 4: Commit failing tests**

```bash
git add src/app/api/jobs/route.test.ts
git commit -m "test: add failing tests for POST with source, agency, jobDescription"
```

---

### Task 5: POST /api/jobs — make tests pass

**Files:**
- Modify: `src/app/api/jobs/route.ts:54-65`

**Step 1: Update POST handler to include new fields**

In `src/app/api/jobs/route.ts`, update the `prisma.job.create` call inside the `POST` function. Replace the `data` object (lines 55-65) with:

```typescript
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
      },
```

**Step 2: Run tests to verify they pass**

Run: `npx vitest run src/app/api/jobs/route.test.ts`

Expected: All tests pass, including the two new ones.

**Step 3: Commit**

```bash
git add src/app/api/jobs/route.ts
git commit -m "feat: support source, agency, jobDescription in POST /api/jobs"
```

---

### Task 6: GET /api/jobs — write failing tests for source filter and search

**Files:**
- Modify: `src/app/api/jobs/route.test.ts`

**Step 1: Write test for source filter**

Add this test inside the existing `describe('GET /api/jobs', ...)` block:

```typescript
  it('filters by source when provided', async () => {
    const mockJobs = [createMockJob({ source: 'recruiter' as any })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?source=recruiter')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toHaveLength(1)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ source: 'recruiter' }),
      })
    )
  })
```

**Step 2: Write test for search matching jobDescription and agency**

Add this test in the same block:

```typescript
  it('search matches jobDescription and agency', async () => {
    const mockJobs = [createMockJob({ agency: 'TechStaff' })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?search=techstaff')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({ agency: expect.any(Object) }),
            expect.objectContaining({ jobDescription: expect.any(Object) }),
          ]),
        }),
      })
    )
  })
```

**Step 3: Run tests to verify they fail**

Run: `npx vitest run src/app/api/jobs/route.test.ts`

Expected: The two new tests FAIL because the GET handler doesn't handle `source` filter or search `agency`/`jobDescription` yet.

**Step 4: Commit failing tests**

```bash
git add src/app/api/jobs/route.test.ts
git commit -m "test: add failing tests for GET source filter and extended search"
```

---

### Task 7: GET /api/jobs — make tests pass

**Files:**
- Modify: `src/app/api/jobs/route.ts:5-27`

**Step 1: Update GET handler to support source filter and extended search**

In `src/app/api/jobs/route.ts`, update the `GET` function. Add `Source` to the import on line 3 and replace the filter logic (lines 7-22) with:

```typescript
import { Status, Source } from '@prisma/client';
```

And inside the GET function, replace the filter-building logic:

```typescript
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const source = searchParams.get('source');

    const where: any = {};

    if (status && status !== 'all') {
      where.status = status as Status;
    }

    if (source) {
      where.source = source as Source;
    }

    if (search) {
      where.OR = [
        { company: { contains: search, mode: 'insensitive' } },
        { jobRole: { contains: search, mode: 'insensitive' } },
        { agency: { contains: search, mode: 'insensitive' } },
        { jobDescription: { contains: search, mode: 'insensitive' } },
      ];
    }
```

**Step 2: Run tests to verify they pass**

Run: `npx vitest run src/app/api/jobs/route.test.ts`

Expected: All tests pass, including the new source filter and search tests.

**Step 3: Commit**

```bash
git add src/app/api/jobs/route.ts
git commit -m "feat: add source filter and extend search to agency/jobDescription in GET /api/jobs"
```

---

### Task 8: PUT /api/jobs/[id] — write failing test for new fields

**Files:**
- Modify: `src/app/api/jobs/[id]/route.test.ts`

**Step 1: Write test for PUT including new fields**

Add this test inside the existing `describe('PUT /api/jobs/[id]', ...)` block:

```typescript
  it('updates job with source, agency, and jobDescription', async () => {
    const mockJob = createMockJob({
      id: 'test-id',
      source: 'recruiter' as any,
      agency: 'TechStaff Inc',
      jobDescription: 'Full stack role',
    })
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Senior Engineer',
        company: 'Updated Corp',
        dateApplied: '2026-01-15',
        status: 'contacted',
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Full stack role',
      },
    })
    const response = await PUT(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.objectContaining({
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Full stack role',
      }),
    })
  })
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`

Expected: New test FAILS because PUT handler doesn't pass `source`, `agency`, or `jobDescription` to Prisma.

**Step 3: Commit failing test**

```bash
git add "src/app/api/jobs/[id]/route.test.ts"
git commit -m "test: add failing test for PUT with source, agency, jobDescription"
```

---

### Task 9: PUT /api/jobs/[id] — make test pass

**Files:**
- Modify: `src/app/api/jobs/[id]/route.ts:48-61`

**Step 1: Update PUT handler data object**

In `src/app/api/jobs/[id]/route.ts`, replace the `data` object inside the `prisma.job.update` call in the PUT function (lines 50-60) with:

```typescript
      data: {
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
      },
```

**Step 2: Run tests to verify they pass**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`

Expected: All tests pass.

**Step 3: Commit**

```bash
git add "src/app/api/jobs/[id]/route.ts"
git commit -m "feat: support source, agency, jobDescription in PUT /api/jobs/[id]"
```

---

### Task 10: PATCH /api/jobs/[id] — write failing test for new fields

**Files:**
- Modify: `src/app/api/jobs/[id]/route.test.ts`

**Step 1: Write test for PATCH with new fields**

Add this test inside the existing `describe('PATCH /api/jobs/[id]', ...)` block:

```typescript
  it('updates source, agency, and jobDescription', async () => {
    const mockJob = createMockJob({
      id: 'test-id',
      source: 'recruiter' as any,
      agency: 'TechStaff Inc',
      jobDescription: 'Updated description',
    })
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: {
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Updated description',
      },
    })
    const response = await PATCH(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: {
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Updated description',
      },
    })
  })
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`

Expected: New test FAILS because PATCH handler doesn't handle `source`, `agency`, or `jobDescription`.

**Step 3: Commit failing test**

```bash
git add "src/app/api/jobs/[id]/route.test.ts"
git commit -m "test: add failing test for PATCH with source, agency, jobDescription"
```

---

### Task 11: PATCH /api/jobs/[id] — make test pass

**Files:**
- Modify: `src/app/api/jobs/[id]/route.ts:80-89`

**Step 1: Add new fields to PATCH handler**

In `src/app/api/jobs/[id]/route.ts`, add handling for the new fields inside the PATCH function, after the existing field checks (after line 89, before the `prisma.job.update` call):

```typescript
    if (body.source) data.source = body.source;
    if (body.agency !== undefined) data.agency = body.agency || null;
    if (body.jobDescription !== undefined) data.jobDescription = body.jobDescription || null;
```

**Step 2: Run tests to verify they pass**

Run: `npx vitest run src/app/api/jobs/[id]/route.test.ts`

Expected: All tests pass.

**Step 3: Commit**

```bash
git add "src/app/api/jobs/[id]/route.ts"
git commit -m "feat: support source, agency, jobDescription in PATCH /api/jobs/[id]"
```

---

### Task 12: Run full test suite and verify

**Step 1: Run all tests**

Run: `npx vitest run`

Expected: All tests pass (20 existing + 6 new = 26 total).

**Step 2: Run TypeScript type check**

Run: `npx tsc --noEmit`

Expected: No type errors.

**Step 3: Final commit (if any unstaged changes remain)**

If clean, no commit needed.
