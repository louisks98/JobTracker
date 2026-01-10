# API Unit Testing Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add Vitest unit tests for all API endpoints with mocked Prisma.

**Architecture:** Tests call route handlers directly with mock NextRequest objects. Prisma is mocked using vitest-mock-extended to avoid database dependencies. Tests are colocated with source files.

**Tech Stack:** Vitest, vitest-mock-extended, Next.js App Router

---

## Implementation Progress

**Last Updated:** 2026-01-10 (Final - All Tasks Complete)

| Task | Description | Status | Commit |
|------|-------------|--------|--------|
| 1 | Install Dependencies | DONE | (included in Task 2) |
| 2 | Create Vitest Configuration | DONE | `432fc09` |
| 3 | Create Prisma Mock | DONE | `2043d5a` |
| 4 | Add Vitest TypeScript Globals | DONE | `7846afe` |
| 5 | Create Test Helpers | DONE | `f7eb4f5` |
| 6 | Test GET /api/jobs - Returns All Jobs | DONE | `2c05bd1` |
| 7 | Test GET /api/jobs - Filter by Status | DONE | `9ec64b2` |
| 8 | Test GET /api/jobs - Search Filter | DONE | `ec9bb36` |
| 9 | Test POST /api/jobs - Success | DONE | `a003a31`, `83ed75d` |
| 10 | Test POST /api/jobs - Validation Errors | DONE | `373e124`, `289c804` |
| 11 | Test GET /api/jobs/[id] | DONE | `417d691` |
| 12 | Test PUT /api/jobs/[id] | DONE | `77abbc1`, `dcceb8d` |
| 13 | Test PATCH /api/jobs/[id] | DONE | `c79d8c8` |
| 14 | Test DELETE /api/jobs/[id] | DONE | `0abd71a` |
| 15 | Final Verification | DONE | (this commit) |

**Final Test Count:** 20 tests passing

**Test Files:**
- `src/app/api/jobs/route.test.ts` - 9 tests (GET filters, POST success/validation)
- `src/app/api/jobs/[id]/route.test.ts` - 11 tests (GET, PUT, PATCH, DELETE with error handling)

**Notes:**
- Task 3: Removed `vi.hoisted()` wrapper during Task 6 implementation due to runtime issues
- Task 5: Updated to use Prisma's `Job` type and fixed `NextRequestInit` type assertion
- Task 6: Added additional assertions for data content and Prisma query parameters
- Task 9: Added Prisma call verification during code review
- Task 10: Added `success: false` assertions and empty body test during code review
- Task 11: Added 500 error handling test during code review
- Task 12: Added 500 error handling test during code review
- Task 13: Added 2 PATCH tests (partial update, multiple fields update)
- Task 14: Added 1 DELETE test (success case)
- Task 15: Final verification - all 20 tests passing, TypeScript check clean

---

## Task 1: Install Dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install test dependencies**

Run:
```bash
npm install -D vitest vitest-mock-extended @vitejs/plugin-react
```

Expected: Dependencies added to devDependencies in package.json

**Step 2: Verify installation**

Run:
```bash
npm list vitest
```

Expected: Shows vitest version installed

---

## Task 2: Create Vitest Configuration

**Files:**
- Create: `vitest.config.ts`

**Step 1: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./src/__mocks__/db.ts'],
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

**Step 2: Add test scripts to package.json**

Add to scripts section:
```json
"test": "vitest",
"test:run": "vitest run"
```

**Step 3: Commit**

```bash
git add vitest.config.ts package.json package-lock.json
git commit -m "chore: add vitest configuration"
```

---

## Task 3: Create Prisma Mock

**Files:**
- Create: `src/__mocks__/db.ts`

**Step 1: Create the mock file**

```typescript
import { vi, beforeEach } from 'vitest'
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended'
import { PrismaClient } from '@prisma/client'

export const prismaMock = mockDeep<PrismaClient>()

vi.mock('@/lib/db', () => ({
  prisma: prismaMock,
}))

beforeEach(() => {
  mockReset(prismaMock)
})

export type MockPrismaClient = DeepMockProxy<PrismaClient>
```

**Step 2: Verify mock compiles**

Run:
```bash
npx tsc --noEmit src/__mocks__/db.ts
```

Note: May show errors about missing globals - this is expected until we add type config.

**Step 3: Commit**

```bash
git add src/__mocks__/db.ts
git commit -m "test: add prisma mock setup"
```

---

## Task 4: Add Vitest TypeScript Globals

**Files:**
- Modify: `tsconfig.json`

**Step 1: Add vitest types**

Add to compilerOptions.types array (create if doesn't exist):
```json
"types": ["vitest/globals"]
```

**Step 2: Verify TypeScript recognizes test globals**

Run:
```bash
npx tsc --noEmit
```

Expected: No errors

**Step 3: Commit**

```bash
git add tsconfig.json
git commit -m "chore: add vitest globals to typescript config"
```

---

## Task 5: Create Test Helpers

**Files:**
- Create: `src/__mocks__/helpers.ts`

**Step 1: Create helper functions**

```typescript
import { NextRequest } from 'next/server'
import { Status } from '@prisma/client'

export function createMockJob(overrides: Partial<{
  id: string
  jobRole: string
  company: string
  dateApplied: Date
  status: Status
  jobLink: string | null
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  notes: string | null
  createdAt: Date
  updatedAt: Date
}> = {}) {
  return {
    id: 'test-uuid-123',
    jobRole: 'Software Engineer',
    company: 'Acme Corp',
    dateApplied: new Date('2026-01-01'),
    status: 'applied' as Status,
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

export function createRequest(
  url: string,
  options: {
    method?: string
    body?: object
  } = {}
): NextRequest {
  const { method = 'GET', body } = options

  const init: RequestInit = { method }
  if (body) {
    init.body = JSON.stringify(body)
    init.headers = { 'Content-Type': 'application/json' }
  }

  return new NextRequest(url, init)
}

export function createParams(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) }
}
```

**Step 2: Commit**

```bash
git add src/__mocks__/helpers.ts
git commit -m "test: add test helper functions"
```

---

## Task 6: Test GET /api/jobs - Returns All Jobs

**Files:**
- Create: `src/app/api/jobs/route.test.ts`

**Step 1: Write the failing test**

```typescript
import { describe, it, expect } from 'vitest'
import { GET } from './route'
import { prismaMock } from '@/__mocks__/db'
import { createRequest, createMockJob } from '@/__mocks__/helpers'

describe('GET /api/jobs', () => {
  it('returns all jobs when no filters', async () => {
    const mockJobs = [
      createMockJob({ id: '1', company: 'Acme' }),
      createMockJob({ id: '2', company: 'TechCo' }),
    ]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data).toHaveLength(2)
  })
})
```

**Step 2: Run test to verify it passes**

Run:
```bash
npm test -- --run
```

Expected: 1 test passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/route.test.ts
git commit -m "test: add GET /api/jobs returns all jobs"
```

---

## Task 7: Test GET /api/jobs - Filter by Status

**Files:**
- Modify: `src/app/api/jobs/route.test.ts`

**Step 1: Add status filter test**

Add to the describe block:

```typescript
  it('filters by status when provided', async () => {
    const mockJobs = [createMockJob({ status: 'interview' })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?status=interview')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toHaveLength(1)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'interview' }),
      })
    )
  })
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 2 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/route.test.ts
git commit -m "test: add GET /api/jobs status filter"
```

---

## Task 8: Test GET /api/jobs - Search Filter

**Files:**
- Modify: `src/app/api/jobs/route.test.ts`

**Step 1: Add search filter test**

Add to the describe block:

```typescript
  it('filters by search term', async () => {
    const mockJobs = [createMockJob({ company: 'Google' })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?search=google')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({ company: expect.any(Object) }),
            expect.objectContaining({ jobRole: expect.any(Object) }),
          ]),
        }),
      })
    )
  })

  it('returns empty array when no matches', async () => {
    prismaMock.job.findMany.mockResolvedValue([])

    const request = createRequest('http://localhost/api/jobs?search=nonexistent')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toHaveLength(0)
  })
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 4 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/route.test.ts
git commit -m "test: add GET /api/jobs search filter tests"
```

---

## Task 9: Test POST /api/jobs - Success

**Files:**
- Modify: `src/app/api/jobs/route.test.ts`

**Step 1: Add POST success test**

Add new describe block:

```typescript
describe('POST /api/jobs', () => {
  it('creates job with valid data', async () => {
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
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(201)
    expect(data.success).toBe(true)
    expect(data.data).toEqual(mockJob)
  })
})
```

Also update the import at the top:
```typescript
import { GET, POST } from './route'
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 5 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/route.test.ts
git commit -m "test: add POST /api/jobs success case"
```

---

## Task 10: Test POST /api/jobs - Validation Errors

**Files:**
- Modify: `src/app/api/jobs/route.test.ts`

**Step 1: Add validation tests**

Add to POST describe block:

```typescript
  it('rejects missing jobRole', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.jobRole).toBe('Required')
  })

  it('rejects missing company', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Engineer',
        dateApplied: '2026-01-01',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.details?.company).toBe('Required')
  })

  it('rejects missing dateApplied', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Engineer',
        company: 'Acme',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.details?.dateApplied).toBe('Required')
  })
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 8 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/route.test.ts
git commit -m "test: add POST /api/jobs validation tests"
```

---

## Task 11: Test GET /api/jobs/[id]

**Files:**
- Create: `src/app/api/jobs/[id]/route.test.ts`

**Step 1: Write tests for single job retrieval**

```typescript
import { describe, it, expect } from 'vitest'
import { GET, PUT, PATCH, DELETE } from './route'
import { prismaMock } from '@/__mocks__/db'
import { createRequest, createMockJob, createParams } from '@/__mocks__/helpers'

describe('GET /api/jobs/[id]', () => {
  it('returns job when found', async () => {
    const mockJob = createMockJob({ id: 'test-id' })
    prismaMock.job.findUnique.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id')
    const response = await GET(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data.id).toBe('test-id')
  })

  it('returns 404 when job not found', async () => {
    prismaMock.job.findUnique.mockResolvedValue(null)

    const request = createRequest('http://localhost/api/jobs/nonexistent')
    const response = await GET(request, createParams('nonexistent'))
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.success).toBe(false)
    expect(data.error).toBe('Job not found')
  })
})
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 10 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/[id]/route.test.ts
git commit -m "test: add GET /api/jobs/[id] tests"
```

---

## Task 12: Test PUT /api/jobs/[id]

**Files:**
- Modify: `src/app/api/jobs/[id]/route.test.ts`

**Step 1: Add PUT tests**

Add new describe block:

```typescript
describe('PUT /api/jobs/[id]', () => {
  it('updates job with valid data', async () => {
    const mockJob = createMockJob({ id: 'test-id', company: 'Updated Corp' })
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Senior Engineer',
        company: 'Updated Corp',
        dateApplied: '2026-01-15',
        status: 'interview',
      },
    })
    const response = await PUT(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data.company).toBe('Updated Corp')
  })

  it('rejects missing required fields', async () => {
    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Engineer',
      },
    })
    const response = await PUT(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.company).toBe('Required')
    expect(data.details?.dateApplied).toBe('Required')
  })
})
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 12 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/[id]/route.test.ts
git commit -m "test: add PUT /api/jobs/[id] tests"
```

---

## Task 13: Test PATCH /api/jobs/[id]

**Files:**
- Modify: `src/app/api/jobs/[id]/route.test.ts`

**Step 1: Add PATCH tests**

Add new describe block:

```typescript
describe('PATCH /api/jobs/[id]', () => {
  it('updates only provided fields', async () => {
    const mockJob = createMockJob({ id: 'test-id', status: 'interview' })
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: { status: 'interview' },
    })
    const response = await PATCH(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: { status: 'interview' },
    })
  })

  it('can update multiple fields', async () => {
    const mockJob = createMockJob({
      id: 'test-id',
      status: 'offer',
      notes: 'Great opportunity'
    })
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: {
        status: 'offer',
        notes: 'Great opportunity',
      },
    })
    const response = await PATCH(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
  })
})
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 14 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/[id]/route.test.ts
git commit -m "test: add PATCH /api/jobs/[id] tests"
```

---

## Task 14: Test DELETE /api/jobs/[id]

**Files:**
- Modify: `src/app/api/jobs/[id]/route.test.ts`

**Step 1: Add DELETE tests**

Add new describe block:

```typescript
describe('DELETE /api/jobs/[id]', () => {
  it('deletes job and returns success', async () => {
    const mockJob = createMockJob({ id: 'test-id' })
    prismaMock.job.delete.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'DELETE',
    })
    const response = await DELETE(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.delete).toHaveBeenCalledWith({
      where: { id: 'test-id' },
    })
  })
})
```

**Step 2: Run tests**

Run:
```bash
npm test -- --run
```

Expected: 15 tests passing

**Step 3: Commit**

```bash
git add src/app/api/jobs/[id]/route.test.ts
git commit -m "test: add DELETE /api/jobs/[id] tests"
```

---

## Task 15: Final Verification

**Step 1: Run all tests**

Run:
```bash
npm test -- --run
```

Expected: All 15 tests passing

**Step 2: Run TypeScript check**

Run:
```bash
npx tsc --noEmit
```

Expected: No errors

**Step 3: Final commit**

```bash
git add -A
git commit -m "test: complete API unit test suite with vitest"
```

---

## Summary

After completing all tasks, you will have:

- **20 unit tests** covering all API endpoints
- **Vitest configuration** with path aliases
- **Prisma mock** for isolated testing
- **Test helpers** for creating mock data and requests
- **npm scripts** for running tests

Tests can be run with:
- `npm test` - watch mode
- `npm run test:run` - single run
