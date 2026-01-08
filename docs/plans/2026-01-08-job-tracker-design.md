# JobTracker Design

Personal job application tracking web app.

## Overview

A table-based web application for tracking job applications through the hiring pipeline. Built for single-user personal use initially, with architecture that supports future multi-user and mobile expansion.

## Tech Stack

- **Framework:** Next.js (App Router)
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Styling:** CSS (globals.css)

## Data Model

### Job Application

| Field        | Type           | Required | Notes                          |
|--------------|----------------|----------|--------------------------------|
| id           | UUID           | auto     | Primary key                    |
| jobRole      | string         | yes      | Position title                 |
| company      | string         | yes      | Company name                   |
| dateApplied  | date           | yes      | When application was submitted |
| status       | enum           | yes      | Current stage in pipeline      |
| jobLink      | string (URL)   | no       | Link to job posting            |
| contactName  | string         | no       | Hiring manager/recruiter name  |
| contactEmail | string         | no       | Contact email                  |
| contactPhone | string         | no       | Contact phone                  |
| notes        | text           | no       | Free-form notes                |
| createdAt    | timestamp      | auto     | Record creation time           |
| updatedAt    | timestamp      | auto     | Last modification time         |

### Status Values

**Active statuses (progression):**
- `applied` - Application submitted
- `first_contact` - Initial response received
- `interview` - Interview stage
- `offer` - Offer received

**Terminal statuses:**
- `accepted` - Offer accepted
- `rejected` - Rejected (can occur at any stage)

## Project Structure

```
job-tracker/
├── src/
│   ├── app/
│   │   ├── page.tsx            # Main table view
│   │   ├── layout.tsx          # Root layout
│   │   └── api/
│   │       └── jobs/
│   │           ├── route.ts    # GET all, POST new
│   │           └── [id]/
│   │               └── route.ts # GET one, PUT, PATCH, DELETE
│   ├── components/
│   │   ├── JobTable.tsx        # Main table component
│   │   ├── JobForm.tsx         # Add/edit form (slide-out panel)
│   │   └── StatusBadge.tsx     # Colored status indicator
│   ├── lib/
│   │   ├── db.ts               # Database connection
│   │   └── types.ts            # TypeScript types
│   └── styles/
│       └── globals.css
├── prisma/
│   └── schema.prisma           # Database schema
├── package.json
└── .env.local                  # Database connection string
```

## User Interface

### Main Table View

- Header with app title and "Add Job" button
- Table columns: Company, Role, Date Applied, Status, Actions
- Sortable columns (click header to sort)
- Filter dropdown for status
- Search box to filter by company or role name

### Table Row Interactions

- Click row to open details/edit panel
- Quick status dropdown in row for fast updates
- Delete button with confirmation dialog

### Add/Edit Form

- Slide-out panel from right side
- All fields from data model
- Status as dropdown selector
- Date picker for dateApplied
- Expandable textarea for notes
- Save and Cancel buttons

### Visual Design

- Status badges with colors:
  - Applied: blue
  - First Contact: purple
  - Interview: yellow
  - Offer: orange
  - Accepted: green
  - Rejected: red
- Responsive layout (table on desktop, cards on mobile)
- Empty state: "No applications yet. Add your first one!"

## API Design

### Endpoints

| Method | Route           | Purpose                                      |
|--------|-----------------|----------------------------------------------|
| GET    | /api/jobs       | List all jobs (?status=, ?search= supported) |
| POST   | /api/jobs       | Create new job application                   |
| GET    | /api/jobs/[id]  | Get single job details                       |
| PUT    | /api/jobs/[id]  | Full update of job                           |
| PATCH  | /api/jobs/[id]  | Partial update (e.g., status only)           |
| DELETE | /api/jobs/[id]  | Delete job application                       |

### Response Format

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Validation failed",
  "details": { "company": "Required" }
}
```

### Validation Rules

- Required fields: jobRole, company, dateApplied, status
- status must be valid enum value
- jobLink validated as URL format (if provided)
- contactEmail validated as email format (if provided)

## Future Considerations

- **Authentication:** Add when opening to public (email/password or OAuth)
- **Mobile app:** React Native, sharing API with web app
- **Additional features:** Reminders, interview scheduling, analytics/stats
