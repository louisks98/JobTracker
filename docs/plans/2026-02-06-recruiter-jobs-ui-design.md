# Recruiter Jobs UI Design

## Problem

The API supports source tracking, agency, and job descriptions, but the UI doesn't expose any of these fields.

## Changes

### Table

Add two new columns between Role and Date Applied:

| Company | Role | Source | Agency | Date Applied | Status | Actions |
|---------|------|--------|--------|-------------|--------|---------|

- **Source column** — colored badge showing `Self Applied`, `Recruiter`, or `Cold Outreach`
- **Agency column** — text or `—` if empty
- **Expandable rows** — chevron icon on each row; clicking it reveals the full job description in a full-width panel below the row
- Both new columns are sortable (following existing sort pattern)

### Form

Three new fields added to the slide-in form:

1. **Source** dropdown — after Status. Options: `Self Applied`, `Recruiter`, `Cold Outreach`. Defaults to `Self Applied`.
2. **Agency** text input — after Source. Only visible when source is `Recruiter` (conditional).
3. **Job Description** textarea — after Contact Info section, before Notes. 8 rows. Placeholder: "Paste job description here..."

### Filter Bar

Add a Source dropdown filter next to the existing Status filter:

`[Search input] [Status dropdown] [Source dropdown]`

Source dropdown options: `All Sources`, `Self Applied`, `Recruiter`, `Cold Outreach`.
Sends `?source=` query parameter to the API.

## No New Components

Reuse existing StatusBadge component for source badges (or follow same pattern). No new files needed — all changes go into existing components.
