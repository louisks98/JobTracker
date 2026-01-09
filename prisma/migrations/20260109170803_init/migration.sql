-- CreateEnum
CREATE TYPE "Status" AS ENUM ('applied', 'first_contact', 'interview', 'offer', 'accepted', 'rejected');

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "jobRole" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "dateApplied" TIMESTAMP(3) NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'applied',
    "jobLink" TEXT,
    "contactName" TEXT,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);
