import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function backfillMissing() {
  // Find jobs that have no status history entries
  const jobs = await prisma.job.findMany({
    where: {
      statusHistory: { none: {} },
    },
    orderBy: { dateApplied: 'asc' },
  });

  console.log(`Found ${jobs.length} jobs without status history`);

  for (const job of jobs) {
    await prisma.statusHistory.create({
      data: {
        jobId: job.id,
        status: 'applied',
        changedAt: job.dateApplied,
      },
    });
    console.log(`  ${job.company} - ${job.jobRole}: added "applied" on ${job.dateApplied.toISOString().slice(0, 10)}`);
  }

  console.log('Backfill complete');
  await prisma.$disconnect();
  await pool.end();
}

backfillMissing().catch(console.error);
