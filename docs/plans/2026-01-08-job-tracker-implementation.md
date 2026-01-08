# JobTracker Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a personal job application tracker with table view, CRUD operations, and status management.

**Architecture:** Next.js App Router with Prisma ORM connecting to PostgreSQL. Single-page app with table view and slide-out form for add/edit. REST API endpoints under /api/jobs.

**Tech Stack:** Next.js 14, React 18, TypeScript, Prisma, PostgreSQL, CSS Modules

---

### Task 1: Project Setup

**Files:**
- Create: `package.json`
- Create: `.env.local`
- Create: `.gitignore`

**Step 1: Initialize Next.js project**

Run:
```bash
npx create-next-app@latest . --typescript --tailwind=no --eslint --app --src-dir --import-alias="@/*" --use-npm
```

Select defaults when prompted. This creates the base Next.js structure.

**Step 2: Install dependencies**

Run:
```bash
npm install prisma @prisma/client
npm install -D @types/node
```

**Step 3: Initialize Prisma**

Run:
```bash
npx prisma init
```

**Step 4: Configure environment**

Update `.env` (created by Prisma):
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/jobtracker?schema=public"
```

**Step 5: Update .gitignore**

Add to `.gitignore`:
```
.env
.env.local
```

**Step 6: Commit**

```bash
git add -A
git commit -m "chore: initialize Next.js project with Prisma"
```

---

### Task 2: Database Schema

**Files:**
- Modify: `prisma/schema.prisma`

**Step 1: Define the schema**

Replace contents of `prisma/schema.prisma`:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Status {
  applied
  first_contact
  interview
  offer
  accepted
  rejected
}

model Job {
  id           String   @id @default(uuid())
  jobRole      String
  company      String
  dateApplied  DateTime
  status       Status   @default(applied)
  jobLink      String?
  contactName  String?
  contactEmail String?
  contactPhone String?
  notes        String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}
```

**Step 2: Generate Prisma client**

Run:
```bash
npx prisma generate
```

Expected: "Generated Prisma Client"

**Step 3: Create and apply migration**

Run:
```bash
npx prisma migrate dev --name init
```

Expected: Migration created and applied successfully.

**Step 4: Commit**

```bash
git add prisma/
git commit -m "feat: add Job model with status enum"
```

---

### Task 3: Database Client & Types

**Files:**
- Create: `src/lib/db.ts`
- Create: `src/lib/types.ts`

**Step 1: Create database client singleton**

Create `src/lib/db.ts`:
```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
```

**Step 2: Create shared types**

Create `src/lib/types.ts`:
```typescript
export const STATUS_OPTIONS = [
  { value: 'applied', label: 'Applied', color: '#3b82f6' },
  { value: 'first_contact', label: 'First Contact', color: '#8b5cf6' },
  { value: 'interview', label: 'Interview', color: '#eab308' },
  { value: 'offer', label: 'Offer', color: '#f97316' },
  { value: 'accepted', label: 'Accepted', color: '#22c55e' },
  { value: 'rejected', label: 'Rejected', color: '#ef4444' },
] as const;

export type StatusValue = typeof STATUS_OPTIONS[number]['value'];

export interface JobFormData {
  jobRole: string;
  company: string;
  dateApplied: string;
  status: StatusValue;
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

**Step 3: Commit**

```bash
git add src/lib/
git commit -m "feat: add database client and shared types"
```

---

### Task 4: API Routes - List and Create

**Files:**
- Create: `src/app/api/jobs/route.ts`

**Step 1: Create jobs collection endpoint**

Create `src/app/api/jobs/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { Status } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const where: any = {};

    if (status && status !== 'all') {
      where.status = status as Status;
    }

    if (search) {
      where.OR = [
        { company: { contains: search, mode: 'insensitive' } },
        { jobRole: { contains: search, mode: 'insensitive' } },
      ];
    }

    const jobs = await prisma.job.findMany({
      where,
      orderBy: { dateApplied: 'desc' },
    });

    return NextResponse.json({ success: true, data: jobs });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch jobs' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const errors: Record<string, string> = {};
    if (!body.jobRole) errors.jobRole = 'Required';
    if (!body.company) errors.company = 'Required';
    if (!body.dateApplied) errors.dateApplied = 'Required';

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    const job = await prisma.job.create({
      data: {
        jobRole: body.jobRole,
        company: body.company,
        dateApplied: new Date(body.dateApplied),
        status: body.status || 'applied',
        jobLink: body.jobLink || null,
        contactName: body.contactName || null,
        contactEmail: body.contactEmail || null,
        contactPhone: body.contactPhone || null,
        notes: body.notes || null,
      },
    });

    return NextResponse.json({ success: true, data: job }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to create job' },
      { status: 500 }
    );
  }
}
```

**Step 2: Verify endpoint starts**

Run:
```bash
npm run dev
```

Visit http://localhost:3000/api/jobs - should return `{"success":true,"data":[]}`

**Step 3: Commit**

```bash
git add src/app/api/
git commit -m "feat: add GET and POST /api/jobs endpoints"
```

---

### Task 5: API Routes - Single Job Operations

**Files:**
- Create: `src/app/api/jobs/[id]/route.ts`

**Step 1: Create single job endpoint**

Create `src/app/api/jobs/[id]/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const job = await prisma.job.findUnique({ where: { id } });

    if (!job) {
      return NextResponse.json(
        { success: false, error: 'Job not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch job' },
      { status: 500 }
    );
  }
}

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

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    const job = await prisma.job.update({
      where: { id },
      data: {
        jobRole: body.jobRole,
        company: body.company,
        dateApplied: new Date(body.dateApplied),
        status: body.status,
        jobLink: body.jobLink || null,
        contactName: body.contactName || null,
        contactEmail: body.contactEmail || null,
        contactPhone: body.contactPhone || null,
        notes: body.notes || null,
      },
    });

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to update job' },
      { status: 500 }
    );
  }
}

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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.job.delete({ where: { id } });

    return NextResponse.json({ success: true, data: null });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to delete job' },
      { status: 500 }
    );
  }
}
```

**Step 2: Commit**

```bash
git add src/app/api/jobs/
git commit -m "feat: add GET, PUT, PATCH, DELETE /api/jobs/[id] endpoints"
```

---

### Task 6: StatusBadge Component

**Files:**
- Create: `src/components/StatusBadge.tsx`
- Create: `src/components/StatusBadge.module.css`

**Step 1: Create StatusBadge component**

Create `src/components/StatusBadge.tsx`:
```typescript
import { STATUS_OPTIONS, StatusValue } from '@/lib/types';
import styles from './StatusBadge.module.css';

interface StatusBadgeProps {
  status: StatusValue;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const option = STATUS_OPTIONS.find((s) => s.value === status);

  return (
    <span
      className={styles.badge}
      style={{ backgroundColor: option?.color || '#6b7280' }}
    >
      {option?.label || status}
    </span>
  );
}
```

**Step 2: Create StatusBadge styles**

Create `src/components/StatusBadge.module.css`:
```css
.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 500;
  color: white;
  text-transform: capitalize;
}
```

**Step 3: Commit**

```bash
git add src/components/
git commit -m "feat: add StatusBadge component"
```

---

### Task 7: JobForm Component

**Files:**
- Create: `src/components/JobForm.tsx`
- Create: `src/components/JobForm.module.css`

**Step 1: Create JobForm component**

Create `src/components/JobForm.tsx`:
```typescript
'use client';

import { useState, useEffect } from 'react';
import { Job } from '@prisma/client';
import { STATUS_OPTIONS, JobFormData } from '@/lib/types';
import styles from './JobForm.module.css';

interface JobFormProps {
  job?: Job | null;
  onSave: (data: JobFormData) => Promise<void>;
  onClose: () => void;
}

export function JobForm({ job, onSave, onClose }: JobFormProps) {
  const [formData, setFormData] = useState<JobFormData>({
    jobRole: '',
    company: '',
    dateApplied: new Date().toISOString().split('T')[0],
    status: 'applied',
    jobLink: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (job) {
      setFormData({
        jobRole: job.jobRole,
        company: job.company,
        dateApplied: new Date(job.dateApplied).toISOString().split('T')[0],
        status: job.status,
        jobLink: job.jobLink || '',
        contactName: job.contactName || '',
        contactEmail: job.contactEmail || '',
        contactPhone: job.contactPhone || '',
        notes: job.notes || '',
      });
    }
  }, [job]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const newErrors: Record<string, string> = {};
    if (!formData.jobRole.trim()) newErrors.jobRole = 'Required';
    if (!formData.company.trim()) newErrors.company = 'Required';
    if (!formData.dateApplied) newErrors.dateApplied = 'Required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      await onSave(formData);
    } catch (error) {
      setErrors({ submit: 'Failed to save. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>{job ? 'Edit Job' : 'Add Job'}</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="company">Company *</label>
            <input
              id="company"
              name="company"
              value={formData.company}
              onChange={handleChange}
              className={errors.company ? styles.errorInput : ''}
            />
            {errors.company && <span className={styles.error}>{errors.company}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="jobRole">Job Role *</label>
            <input
              id="jobRole"
              name="jobRole"
              value={formData.jobRole}
              onChange={handleChange}
              className={errors.jobRole ? styles.errorInput : ''}
            />
            {errors.jobRole && <span className={styles.error}>{errors.jobRole}</span>}
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="dateApplied">Date Applied *</label>
              <input
                id="dateApplied"
                name="dateApplied"
                type="date"
                value={formData.dateApplied}
                onChange={handleChange}
                className={errors.dateApplied ? styles.errorInput : ''}
              />
              {errors.dateApplied && <span className={styles.error}>{errors.dateApplied}</span>}
            </div>

            <div className={styles.field}>
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="jobLink">Job Posting Link</label>
            <input
              id="jobLink"
              name="jobLink"
              type="url"
              value={formData.jobLink}
              onChange={handleChange}
              placeholder="https://..."
            />
          </div>

          <div className={styles.section}>
            <h3>Contact Info</h3>
            <div className={styles.field}>
              <label htmlFor="contactName">Name</label>
              <input
                id="contactName"
                name="contactName"
                value={formData.contactName}
                onChange={handleChange}
              />
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="contactEmail">Email</label>
                <input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  value={formData.contactEmail}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="contactPhone">Phone</label>
                <input
                  id="contactPhone"
                  name="contactPhone"
                  type="tel"
                  value={formData.contactPhone}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
            />
          </div>

          {errors.submit && <div className={styles.submitError}>{errors.submit}</div>}

          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={styles.saveBtn}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

**Step 2: Create JobForm styles**

Create `src/components/JobForm.module.css`:
```css
.overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: flex-end;
  z-index: 100;
}

.panel {
  width: 100%;
  max-width: 480px;
  height: 100%;
  background: white;
  overflow-y: auto;
  box-shadow: -4px 0 20px rgba(0, 0, 0, 0.15);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
  position: sticky;
  top: 0;
  background: white;
}

.header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.closeBtn {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #6b7280;
  line-height: 1;
}

.closeBtn:hover {
  color: #111827;
}

.form {
  padding: 24px;
}

.field {
  margin-bottom: 20px;
}

.field label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  margin-bottom: 6px;
}

.field input,
.field select,
.field textarea {
  width: 100%;
  padding: 10px 12px;
  font-size: 14px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  box-sizing: border-box;
}

.field input:focus,
.field select:focus,
.field textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.errorInput {
  border-color: #ef4444 !important;
}

.error {
  color: #ef4444;
  font-size: 12px;
  margin-top: 4px;
  display: block;
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #e5e7eb;
}

.section h3 {
  font-size: 14px;
  font-weight: 600;
  color: #6b7280;
  margin: 0 0 16px 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.submitError {
  background: #fef2f2;
  color: #dc2626;
  padding: 12px;
  border-radius: 6px;
  font-size: 14px;
  margin-bottom: 20px;
}

.actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #e5e7eb;
}

.cancelBtn {
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  color: #374151;
  cursor: pointer;
}

.cancelBtn:hover {
  background: #f9fafb;
}

.saveBtn {
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 500;
  border: none;
  border-radius: 6px;
  background: #3b82f6;
  color: white;
  cursor: pointer;
}

.saveBtn:hover {
  background: #2563eb;
}

.saveBtn:disabled {
  background: #93c5fd;
  cursor: not-allowed;
}
```

**Step 3: Commit**

```bash
git add src/components/
git commit -m "feat: add JobForm component with slide-out panel"
```

---

### Task 8: JobTable Component

**Files:**
- Create: `src/components/JobTable.tsx`
- Create: `src/components/JobTable.module.css`

**Step 1: Create JobTable component**

Create `src/components/JobTable.tsx`:
```typescript
'use client';

import { useState } from 'react';
import { Job } from '@prisma/client';
import { StatusBadge } from './StatusBadge';
import { STATUS_OPTIONS, StatusValue } from '@/lib/types';
import styles from './JobTable.module.css';

interface JobTableProps {
  jobs: Job[];
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: StatusValue) => void;
}

type SortField = 'company' | 'jobRole' | 'dateApplied' | 'status';
type SortDirection = 'asc' | 'desc';

export function JobTable({ jobs, onEdit, onDelete, onStatusChange }: JobTableProps) {
  const [sortField, setSortField] = useState<SortField>('dateApplied');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedJobs = [...jobs].sort((a, b) => {
    let aVal: any = a[sortField];
    let bVal: any = b[sortField];

    if (sortField === 'dateApplied') {
      aVal = new Date(aVal).getTime();
      bVal = new Date(bVal).getTime();
    } else {
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();
    }

    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleDeleteClick = (id: string) => {
    if (deleteConfirm === id) {
      onDelete(id);
      setDeleteConfirm(null);
    } else {
      setDeleteConfirm(id);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <span className={styles.sortIcon}>↕</span>;
    return <span className={styles.sortIcon}>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  if (jobs.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No applications yet. Add your first one!</p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th onClick={() => handleSort('company')}>
              Company <SortIcon field="company" />
            </th>
            <th onClick={() => handleSort('jobRole')}>
              Role <SortIcon field="jobRole" />
            </th>
            <th onClick={() => handleSort('dateApplied')}>
              Date Applied <SortIcon field="dateApplied" />
            </th>
            <th onClick={() => handleSort('status')}>
              Status <SortIcon field="status" />
            </th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedJobs.map((job) => (
            <tr key={job.id} onClick={() => onEdit(job)}>
              <td className={styles.company}>
                {job.company}
                {job.jobLink && (
                  <a
                    href={job.jobLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={styles.link}
                  >
                    ↗
                  </a>
                )}
              </td>
              <td>{job.jobRole}</td>
              <td>{formatDate(job.dateApplied)}</td>
              <td onClick={(e) => e.stopPropagation()}>
                <select
                  value={job.status}
                  onChange={(e) => onStatusChange(job.id, e.target.value as StatusValue)}
                  className={styles.statusSelect}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => handleDeleteClick(job.id)}
                  className={`${styles.deleteBtn} ${deleteConfirm === job.id ? styles.confirm : ''}`}
                  onBlur={() => setDeleteConfirm(null)}
                >
                  {deleteConfirm === job.id ? 'Confirm?' : 'Delete'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

**Step 2: Create JobTable styles**

Create `src/components/JobTable.module.css`:
```css
.wrapper {
  overflow-x: auto;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.table th {
  text-align: left;
  padding: 12px 16px;
  background: #f9fafb;
  border-bottom: 2px solid #e5e7eb;
  font-weight: 600;
  color: #374151;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.table th:hover {
  background: #f3f4f6;
}

.table th:last-child {
  cursor: default;
}

.sortIcon {
  margin-left: 4px;
  color: #9ca3af;
}

.table td {
  padding: 14px 16px;
  border-bottom: 1px solid #e5e7eb;
  color: #111827;
}

.table tbody tr {
  cursor: pointer;
  transition: background-color 0.15s;
}

.table tbody tr:hover {
  background: #f9fafb;
}

.company {
  font-weight: 500;
}

.link {
  margin-left: 8px;
  color: #3b82f6;
  text-decoration: none;
  font-size: 12px;
}

.link:hover {
  text-decoration: underline;
}

.statusSelect {
  padding: 6px 10px;
  font-size: 13px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: white;
  cursor: pointer;
}

.statusSelect:focus {
  outline: none;
  border-color: #3b82f6;
}

.deleteBtn {
  padding: 6px 12px;
  font-size: 13px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: white;
  color: #6b7280;
  cursor: pointer;
}

.deleteBtn:hover {
  border-color: #ef4444;
  color: #ef4444;
}

.deleteBtn.confirm {
  background: #ef4444;
  border-color: #ef4444;
  color: white;
}

.empty {
  text-align: center;
  padding: 60px 20px;
  color: #6b7280;
}

.empty p {
  font-size: 16px;
  margin: 0;
}

@media (max-width: 768px) {
  .table th,
  .table td {
    padding: 10px 12px;
  }
}
```

**Step 3: Commit**

```bash
git add src/components/
git commit -m "feat: add JobTable component with sorting and inline status"
```

---

### Task 9: Main Page Integration

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/page.module.css`
- Modify: `src/app/globals.css`

**Step 1: Update global styles**

Replace contents of `src/app/globals.css`:
```css
* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

html,
body {
  max-width: 100vw;
  overflow-x: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
    Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
  background: #f9fafb;
  color: #111827;
}

a {
  color: inherit;
  text-decoration: none;
}
```

**Step 2: Create page styles**

Create `src/app/page.module.css`:
```css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 24px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.title {
  font-size: 28px;
  font-weight: 700;
  color: #111827;
}

.addBtn {
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 500;
  border: none;
  border-radius: 6px;
  background: #3b82f6;
  color: white;
  cursor: pointer;
}

.addBtn:hover {
  background: #2563eb;
}

.filters {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.searchInput {
  flex: 1;
  max-width: 300px;
  padding: 10px 14px;
  font-size: 14px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
}

.searchInput:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.statusFilter {
  padding: 10px 14px;
  font-size: 14px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
}

.statusFilter:focus {
  outline: none;
  border-color: #3b82f6;
}

.tableCard {
  background: white;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #6b7280;
}

@media (max-width: 640px) {
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .filters {
    flex-direction: column;
  }

  .searchInput {
    max-width: none;
  }
}
```

**Step 3: Create main page**

Replace contents of `src/app/page.tsx`:
```typescript
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Job } from '@prisma/client';
import { JobTable } from '@/components/JobTable';
import { JobForm } from '@/components/JobForm';
import { STATUS_OPTIONS, StatusValue, JobFormData, ApiResponse } from '@/lib/types';
import styles from './page.module.css';

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchJobs = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search) params.set('search', search);

    const res = await fetch(`/api/jobs?${params}`);
    const data: ApiResponse<Job[]> = await res.json();
    if (data.success && data.data) {
      setJobs(data.data);
    }
    setLoading(false);
  }, [statusFilter, search]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSave = async (formData: JobFormData) => {
    if (editingJob) {
      const res = await fetch(`/api/jobs/${editingJob.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data: ApiResponse<Job> = await res.json();
      if (data.success) {
        await fetchJobs();
        setShowForm(false);
        setEditingJob(null);
      }
    } else {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data: ApiResponse<Job> = await res.json();
      if (data.success) {
        await fetchJobs();
        setShowForm(false);
      }
    }
  };

  const handleEdit = (job: Job) => {
    setEditingJob(job);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
    const data: ApiResponse<null> = await res.json();
    if (data.success) {
      await fetchJobs();
    }
  };

  const handleStatusChange = async (id: string, status: StatusValue) => {
    const res = await fetch(`/api/jobs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data: ApiResponse<Job> = await res.json();
    if (data.success) {
      await fetchJobs();
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingJob(null);
  };

  return (
    <main className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Job Tracker</h1>
        <button className={styles.addBtn} onClick={() => setShowForm(true)}>
          + Add Job
        </button>
      </div>

      <div className={styles.filters}>
        <input
          type="text"
          placeholder="Search company or role..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.searchInput}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.statusFilter}
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.tableCard}>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : (
          <JobTable
            jobs={jobs}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
          />
        )}
      </div>

      {showForm && (
        <JobForm
          job={editingJob}
          onSave={handleSave}
          onClose={handleCloseForm}
        />
      )}
    </main>
  );
}
```

**Step 4: Verify app works**

Run:
```bash
npm run dev
```

Visit http://localhost:3000 - should see the Job Tracker with empty state.

**Step 5: Commit**

```bash
git add src/app/
git commit -m "feat: add main page with table, filters, and form integration"
```

---

### Task 10: Update Layout

**Files:**
- Modify: `src/app/layout.tsx`

**Step 1: Update layout**

Replace contents of `src/app/layout.tsx`:
```typescript
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Job Tracker',
  description: 'Track your job applications',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

**Step 2: Commit**

```bash
git add src/app/layout.tsx
git commit -m "chore: update layout with app metadata"
```

---

### Task 11: Final Verification

**Step 1: Run the app**

Run:
```bash
npm run dev
```

**Step 2: Test all features**

1. Visit http://localhost:3000
2. Click "Add Job" - form should slide in from right
3. Fill in Company: "Test Corp", Role: "Developer", Date: today
4. Click Save - job should appear in table
5. Click the row - edit form should open with data populated
6. Change status using dropdown in table - should update immediately
7. Use search box - should filter by company/role
8. Use status filter dropdown - should filter by status
9. Click Delete, then Confirm - job should be removed

**Step 3: Run build to check for errors**

Run:
```bash
npm run build
```

Expected: Build completes successfully.

**Step 4: Final commit**

```bash
git add -A
git commit -m "chore: complete JobTracker v1 implementation"
```

---

## Summary

10 tasks implementing:
- Next.js project with App Router
- PostgreSQL database with Prisma ORM
- REST API with full CRUD operations
- JobTable with sorting and inline status changes
- JobForm slide-out panel for add/edit
- Search and status filtering
- Responsive styling
