-- CreateEnum
CREATE TYPE "Source" AS ENUM ('self_applied', 'recruiter', 'cold_outreach');

-- AlterEnum
ALTER TYPE "Status" ADD VALUE 'contacted';

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "agency" TEXT,
ADD COLUMN     "jobDescription" TEXT,
ADD COLUMN     "source" "Source" NOT NULL DEFAULT 'self_applied';
