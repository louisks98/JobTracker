# Recruiter Jobs & Job Descriptions Design

## Problem

Jobs don't always come from self-applying. Recruiters reach out with job descriptions, and cold outreach to companies is another source. The app needs to track where a job came from, store job description text, and support a "contacted" status for recruiter-sourced jobs.

## Data Model Changes

### New `Source` enum

```
self_applied    — User applied directly
recruiter       — A recruiter reached out
cold_outreach   — User cold-emailed the company
```

### New fields on `Job` model

| Field            | Type      | Notes                                      |
|------------------|-----------|--------------------------------------------|
| `source`         | `Source`  | Required. Default: `self_applied`          |
| `agency`         | `String?` | Optional. Recruiter's agency name          |
| `jobDescription` | `String?` | Optional. Full job description text (Text) |

### Updated `Status` enum

Add `contacted` as a new status before `applied`:

```
contacted → applied → first_contact → interview → offer → accepted/rejected
```

- `contacted` is the natural starting status for `recruiter` source jobs.
- `applied` remains the default for `self_applied` and `cold_outreach`.

### Migration

Non-destructive migration:

1. Add `Source` enum with `self_applied`, `recruiter`, `cold_outreach`
2. Add `source` column with default `self_applied` (safe for existing rows)
3. Add `agency` as nullable string
4. Add `jobDescription` as nullable text
5. Add `contacted` to the `Status` enum

## API Changes

### POST `/api/jobs`

New optional fields in request body:

- `source` — defaults to `self_applied` if omitted (backward compatible)
- `agency` — optional string
- `jobDescription` — optional text

### GET `/api/jobs`

- Add `?source=` filter parameter alongside existing `?status=` and `?search=`
- Search (`?search=`) also matches inside `jobDescription` and `agency`

### PUT / PATCH `/api/jobs/[id]`

Accept the new fields for updates.

### Validation

- `source` must be a valid `Source` enum value
- `agency` is only relevant when `source` is `recruiter`, but no hard enforcement
- `jobDescription` has no length limit (stored as `Text` in Postgres)

### Response format

No changes. New fields appear in the existing `data` object.

No new endpoints needed.

## Testing

New tests following existing patterns (mocked Prisma, no DB):

**POST `/api/jobs`:**
- Create job with `source: recruiter`, `agency`, and `jobDescription`
- Create job with `source: cold_outreach`
- Default `source` is `self_applied` when omitted
- Invalid `source` value returns 400

**GET `/api/jobs`:**
- Filter by `?source=recruiter`
- Search matches inside `jobDescription` and `agency`

**PATCH `/api/jobs/[id]`:**
- Update `source`, `agency`, `jobDescription` fields

**PUT `/api/jobs/[id]`:**
- Full update includes new fields
