# Recruiter Jobs UI Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add source/agency/jobDescription fields to the form, table (with expandable rows for job descriptions), and a source filter dropdown.

**Architecture:** Modify existing components (JobForm, JobTable, page) and their CSS modules. Create a SourceBadge component following the StatusBadge pattern. No new pages or API changes needed.

**Tech Stack:** React (Next.js), CSS Modules, TypeScript

---

### Task 1: Add SourceBadge component

**Files:**
- Create: `src/components/SourceBadge.tsx`
- Create: `src/components/SourceBadge.module.css`

**Step 1: Create the CSS module**

Create `src/components/SourceBadge.module.css`:

```css
.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 500;
  color: white;
}
```

**Step 2: Create the component**

Create `src/components/SourceBadge.tsx`:

```tsx
import { SOURCE_OPTIONS, SourceValue } from '@/lib/types';
import styles from './SourceBadge.module.css';

const SOURCE_COLORS: Record<string, string> = {
  self_applied: '#3b82f6',
  recruiter: '#8b5cf6',
  cold_outreach: '#f97316',
};

interface SourceBadgeProps {
  source: SourceValue;
}

export function SourceBadge({ source }: SourceBadgeProps) {
  const option = SOURCE_OPTIONS.find((s) => s.value === source);

  return (
    <span
      className={styles.badge}
      style={{ backgroundColor: SOURCE_COLORS[source] || '#6b7280' }}
    >
      {option?.label || source}
    </span>
  );
}
```

**Step 3: Commit**

```bash
git add src/components/SourceBadge.tsx src/components/SourceBadge.module.css
git commit -m "feat: add SourceBadge component"
```

---

### Task 2: Add source filter to page

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/page.module.css`

**Step 1: Add source filter state and pass to API**

In `src/app/page.tsx`:

1. Update the import on line 7 to also import `SOURCE_OPTIONS`:
```typescript
import { STATUS_OPTIONS, SOURCE_OPTIONS, StatusValue, JobFormData, ApiResponse } from '@/lib/types';
```

2. Add state after `statusFilter` (line 17):
```typescript
const [sourceFilter, setSourceFilter] = useState('all');
```

3. In `fetchJobs` (line 41), add source param after the status param line:
```typescript
if (sourceFilter !== 'all') params.set('source', sourceFilter);
```

4. Add `sourceFilter` to the `useCallback` dependency array on line 58:
```typescript
}, [statusFilter, sourceFilter, debouncedSearch]);
```

5. After the status filter `<select>` (after line 184), add:
```tsx
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className={styles.sourceFilter}
        >
          <option value="all">All Sources</option>
          {SOURCE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
```

**Step 2: Add CSS for source filter**

In `src/app/page.module.css`, after the `.statusFilter:focus` rule (line 67), add:

```css
.sourceFilter {
  padding: 10px 14px;
  font-size: 14px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
}

.sourceFilter:focus {
  outline: none;
  border-color: #3b82f6;
}
```

**Step 3: Commit**

```bash
git add src/app/page.tsx src/app/page.module.css
git commit -m "feat: add source filter dropdown to page"
```

---

### Task 3: Add source, agency, and expandable job description to table

**Files:**
- Modify: `src/components/JobTable.tsx`
- Modify: `src/components/JobTable.module.css`

**Step 1: Update the JobTable component**

Replace the full contents of `src/components/JobTable.tsx` with:

```tsx
'use client';

import { useState } from 'react';
import { Job } from '@prisma/client';
import { SourceBadge } from './SourceBadge';
import { STATUS_OPTIONS, StatusValue, SourceValue } from '@/lib/types';
import styles from './JobTable.module.css';

interface JobTableProps {
  jobs: Job[];
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: StatusValue) => void;
}

type SortField = 'company' | 'jobRole' | 'source' | 'agency' | 'dateApplied' | 'status';
type SortDirection = 'asc' | 'desc';

function SortIcon({ field, sortField, sortDirection }: { field: SortField; sortField: SortField; sortDirection: SortDirection }) {
  if (sortField !== field) return <span className={styles.sortIcon}>↕</span>;
  return <span className={styles.sortIcon}>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
}

export function JobTable({ jobs, onEdit, onDelete, onStatusChange }: JobTableProps) {
  const [sortField, setSortField] = useState<SortField>('dateApplied');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const sortedJobs = [...jobs].sort((a, b) => {
    let aVal: string | number = '';
    let bVal: string | number = '';

    if (sortField === 'dateApplied') {
      aVal = new Date(a.dateApplied).getTime();
      bVal = new Date(b.dateApplied).getTime();
    } else {
      aVal = String(a[sortField] || '').toLowerCase();
      bVal = String(b[sortField] || '').toLowerCase();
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

  if (jobs.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No applications yet. Add your first one!</p>
      </div>
    );
  }

  const columnCount = 7;

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th onClick={() => handleSort('company')}>
              Company <SortIcon field="company" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('jobRole')}>
              Role <SortIcon field="jobRole" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('source')}>
              Source <SortIcon field="source" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('agency')}>
              Agency <SortIcon field="agency" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('dateApplied')}>
              Date Applied <SortIcon field="dateApplied" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('status')}>
              Status <SortIcon field="status" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedJobs.map((job) => {
            const isExpanded = expandedRows.has(job.id);
            return (
              <>
                <tr key={job.id} onClick={() => onEdit(job)}>
                  <td className={styles.company}>
                    {job.jobDescription && (
                      <button
                        className={`${styles.expandBtn} ${isExpanded ? styles.expanded : ''}`}
                        onClick={(e) => toggleExpand(job.id, e)}
                        title={isExpanded ? 'Collapse' : 'Expand job description'}
                      >
                        &#9654;
                      </button>
                    )}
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
                  <td>
                    <SourceBadge source={job.source as SourceValue} />
                  </td>
                  <td className={styles.agency}>{job.agency || '—'}</td>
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
                {isExpanded && job.jobDescription && (
                  <tr key={`${job.id}-desc`} className={styles.expandedRow}>
                    <td colSpan={columnCount} className={styles.expandedContent}>
                      <div className={styles.jobDescription}>
                        <strong>Job Description</strong>
                        <p>{job.jobDescription}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

**Step 2: Add CSS for new table features**

In `src/components/JobTable.module.css`, add before the `@media` rule:

```css
.agency {
  color: #6b7280;
}

.expandBtn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0 6px 0 0;
  font-size: 10px;
  color: #9ca3af;
  transition: transform 0.15s;
  display: inline-block;
}

.expandBtn:hover {
  color: #374151;
}

.expandBtn.expanded {
  transform: rotate(90deg);
}

.expandedRow {
  cursor: default;
}

.expandedRow:hover {
  background: transparent !important;
}

.expandedContent {
  padding: 0 16px 16px 16px !important;
  border-bottom: 1px solid #e5e7eb;
}

.jobDescription {
  background: #f9fafb;
  border-radius: 6px;
  padding: 16px;
  font-size: 13px;
  color: #374151;
  line-height: 1.6;
}

.jobDescription strong {
  display: block;
  margin-bottom: 8px;
  color: #6b7280;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.jobDescription p {
  margin: 0;
  white-space: pre-wrap;
}
```

**Step 3: Commit**

```bash
git add src/components/JobTable.tsx src/components/JobTable.module.css
git commit -m "feat: add source, agency columns and expandable job description to table"
```

---

### Task 4: Add source, agency, and job description to form

**Files:**
- Modify: `src/components/JobForm.tsx`

**Step 1: Update the form**

In `src/components/JobForm.tsx`:

1. Update the import on line 5 to also import `SOURCE_OPTIONS`:
```typescript
import { STATUS_OPTIONS, SOURCE_OPTIONS, JobFormData } from '@/lib/types';
```

2. Add new fields to the initial form state (after line 24, `notes: ''`):
```typescript
    source: 'self_applied',
    agency: '',
    jobDescription: '',
```

3. In the `useEffect` that populates edit data (lines 29-42), add the new fields after `notes`:
```typescript
        source: job.source || 'self_applied',
        agency: job.agency || '',
        jobDescription: job.jobDescription || '',
```

4. After the Status field row (after line 143, the closing `</div>` of the `.row` containing dateApplied and status), add the source and agency fields:

```tsx
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="source">Source</label>
              <select
                id="source"
                name="source"
                value={formData.source}
                onChange={handleChange}
              >
                {SOURCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {formData.source === 'recruiter' && (
              <div className={styles.field}>
                <label htmlFor="agency">Agency</label>
                <input
                  id="agency"
                  name="agency"
                  value={formData.agency}
                  onChange={handleChange}
                />
              </div>
            )}
          </div>
```

5. After the Contact Info section (after line 192, the closing `</div>` of the `.section`), add the job description field:

```tsx
          <div className={styles.field}>
            <label htmlFor="jobDescription">Job Description</label>
            <textarea
              id="jobDescription"
              name="jobDescription"
              value={formData.jobDescription}
              onChange={handleChange}
              rows={8}
              placeholder="Paste job description here..."
            />
          </div>
```

**Step 2: Commit**

```bash
git add src/components/JobForm.tsx
git commit -m "feat: add source, agency, and job description fields to form"
```

---

### Task 5: Update search placeholder and verify

**Files:**
- Modify: `src/app/page.tsx`

**Step 1: Update search placeholder**

In `src/app/page.tsx`, update the search input placeholder (line 169) to reflect that search now covers more fields:

```
placeholder="Search company, role, agency..."
```

**Step 2: Verify the app builds**

Run: `npx next build`

Expected: Build succeeds with no errors.

**Step 3: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat: update search placeholder for new searchable fields"
```
