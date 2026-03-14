import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
    });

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

    const validSources = ['self_applied', 'recruiter', 'cold_outreach'];
    if (body.source && !validSources.includes(body.source)) {
      errors.source = 'Invalid source value';
    }

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    const existingJob = await prisma.job.findUnique({ where: { id } });
    const statusChanged = existingJob && body.status && existingJob.status !== body.status;

    const data: any = {
      jobRole: body.jobRole,
      company: body.company,
      dateApplied: new Date(body.dateApplied),
      status: body.status,
      source: body.source || 'self_applied',
      agency: body.agency || null,
      jobDescription: body.jobDescription || null,
      jobLink: body.jobLink || null,
      contactName: body.contactName || null,
      contactEmail: body.contactEmail || null,
      contactPhone: body.contactPhone || null,
      notes: body.notes || null,
    };

    if (statusChanged) {
      data.statusHistory = {
        create: { status: body.status },
      };
    }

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
    if (body.source) data.source = body.source;
    if (body.agency !== undefined) data.agency = body.agency || null;
    if (body.jobDescription !== undefined) data.jobDescription = body.jobDescription || null;

    // Check if status is changing
    if (body.status) {
      const existingJob = await prisma.job.findUnique({ where: { id } });
      if (existingJob && existingJob.status !== body.status) {
        data.statusHistory = {
          create: { status: body.status },
        };
      }
    }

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
