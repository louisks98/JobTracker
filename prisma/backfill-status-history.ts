import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function backfill() {
  const jobs = await prisma.job.findMany();
  console.log(`Found ${jobs.length} jobs to backfill`);

  for (const job of jobs) {
    const entries = [];

    // Always create an initial "applied" entry at createdAt
    entries.push({
      jobId: job.id,
      status: 'applied' as const,
      changedAt: job.createdAt,
    });

    // If current status differs from applied, add a second entry at updatedAt
    if (job.status !== 'applied') {
      entries.push({
        jobId: job.id,
        status: job.status,
        changedAt: job.updatedAt,
      });
    }

    await prisma.statusHistory.createMany({ data: entries });
    console.log(`  ${job.company} - ${job.jobRole}: ${entries.length} entries`);
  }

  console.log('Backfill complete');
  await prisma.$disconnect();
  await pool.end();
}

backfill().catch(console.error);
