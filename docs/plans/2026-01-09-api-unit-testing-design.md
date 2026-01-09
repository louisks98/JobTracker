# API Unit Testing Design

Add unit tests for the JobTracker API endpoints using Vitest with mocked Prisma.

## Testing Stack

- **Framework:** Vitest
- **Mocking:** vitest-mock-extended for type-safe Prisma mocks
- **Environment:** Node (API routes run server-side)

## Project Structure

```
src/
├── lib/
│   └── db.ts                    # Existing - exports prisma client
├── app/api/jobs/
│   ├── route.ts                 # Existing
│   └── route.test.ts            # New - tests alongside source
├── app/api/jobs/[id]/
│   ├── route.ts                 # Existing
│   └── route.test.ts            # New
└── __mocks__/
    └── db.ts                    # Prisma mock for all tests
```

## Dependencies

```json
{
  "devDependencies": {
    "vitest": "^3.x",
    "vitest-mock-extended": "^2.x",
    "@vitejs/plugin-react": "^4.x"
  }
}
```

## Configuration

### vitest.config.ts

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

### package.json scripts

```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage"
  }
}
```

## Mocking Strategy

### Prisma Mock (src/__mocks__/db.ts)

```typescript
import { vi, beforeEach } from 'vitest'
import { mockDeep, mockReset } from 'vitest-mock-extended'
import type { PrismaClient } from '@prisma/client'

const prismaMock = mockDeep<PrismaClient>()

vi.mock('@/lib/db', () => ({ prisma: prismaMock }))

beforeEach(() => mockReset(prismaMock))

export { prismaMock }
```

### Calling Route Handlers

Test route handlers directly by passing mock `NextRequest` objects:

```typescript
import { GET, POST } from './route'
import { NextRequest } from 'next/server'

const request = new NextRequest('http://localhost/api/jobs', {
  method: 'POST',
  body: JSON.stringify({ jobRole: 'Engineer', company: 'Acme' })
})

const response = await POST(request)
const data = await response.json()

expect(response.status).toBe(201)
```

## Test Coverage

### GET /api/jobs

- Returns all jobs when no filters
- Filters by status when `?status=applied`
- Filters by search term when `?search=google`
- Combines status and search filters
- Returns empty array when no matches

### POST /api/jobs

- Creates job with valid data, returns 201
- Rejects missing required fields (jobRole, company, dateApplied, status)
- Rejects invalid status enum value
- Validates URL format for jobLink (if provided)
- Validates email format for contactEmail (if provided)

### GET /api/jobs/[id]

- Returns job when found
- Returns 404 when job doesn't exist

### PUT /api/jobs/[id]

- Updates all fields with valid data
- Returns 404 when job doesn't exist
- Validates required fields

### PATCH /api/jobs/[id]

- Updates only provided fields
- Returns 404 when job doesn't exist

### DELETE /api/jobs/[id]

- Deletes job and returns success
- Returns 404 when job doesn't exist

## Running Tests

| Command | Purpose |
|---------|---------|
| `npm test` | Watch mode during development |
| `npm run test:run` | Single run for CI |
| `npm run test:coverage` | With coverage report |
