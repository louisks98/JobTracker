# JobTracker

A job application tracking app built with Next.js and PostgreSQL.

## Prerequisites

- Node.js 18+
- PostgreSQL database

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Create a `.env` file with your database connection:

   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/jobtracker"
   ```

3. **Set up the database**

   ```bash
   npx prisma migrate dev
   ```

   This creates the database tables and generates the Prisma client.

## Running the Server

**Development mode** (with hot reload):

```bash
npm run dev
```

**Production mode**:

```bash
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Running Tests

**Watch mode** (re-runs on file changes):

```bash
npm test
```

**Single run**:

```bash
npm run test:run
```

## Project Structure

- `src/app/api/` - API routes
- `src/lib/` - Shared utilities (database client)
- `prisma/` - Database schema and migrations

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
