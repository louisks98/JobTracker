import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { Status, Source } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const source = searchParams.get('source');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    const where: any = {};

    if (status && status !== 'all') {
      where.status = status as Status;
    }

    if (source) {
      where.source = source as Source;
    }

    if (search) {
      where.OR = [
        { company: { contains: search, mode: 'insensitive' } },
        { jobRole: { contains: search, mode: 'insensitive' } },
        { agency: { contains: search, mode: 'insensitive' } },
        { jobDescription: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (dateFrom || dateTo) {
      where.dateApplied = {};
      if (dateFrom) where.dateApplied.gte = new Date(dateFrom);
      if (dateTo) where.dateApplied.lte = new Date(dateTo + 'T23:59:59.999Z');
    }

    const jobs = await prisma.job.findMany({
      where,
      orderBy: { dateApplied: 'desc' },
      include: {
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
    });

    return NextResponse.json({ success: true, data: jobs });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch jobs' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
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

    const job = await prisma.job.create({
      data: {
        jobRole: body.jobRole,
        company: body.company,
        dateApplied: new Date(body.dateApplied),
        status: body.status || 'applied',
        source: body.source || 'self_applied',
        agency: body.agency || null,
        jobDescription: body.jobDescription || null,
        jobLink: body.jobLink || null,
        contactName: body.contactName || null,
        contactEmail: body.contactEmail || null,
        contactPhone: body.contactPhone || null,
        notes: body.notes || null,
        statusHistory: {
          create: { status: body.status || 'applied' },
        },
      },
    });

    return NextResponse.json({ success: true, data: job }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to create job' },
      { status: 500 }
    );
  }
}
