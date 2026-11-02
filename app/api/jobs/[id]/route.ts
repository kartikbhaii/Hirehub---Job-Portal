import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Job from "@/app/models/Job";
import mongoose from "mongoose";
import { verifyToken } from "@/app/lib/auth";
import Application from "@/app/models/Application";

const jobTypes = ["Full-time", "Part-time", "Contract", "Internship"];

async function getOwnedJob(req: Request, id: string): Promise<NextResponse | null> {
  const user = verifyToken(req);
  if (!user || user.role !== "recruiter") {
    return NextResponse.json({ message: "Recruiter access required" }, { status: 403 });
  }

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Job not found" }, { status: 404 });
  }

  const job = await Job.findById(id);
  if (!job) {
    return NextResponse.json({ message: "Job not found" }, { status: 404 });
  }
  if (job.recruiterId.toString() !== user.userId) {
    return NextResponse.json({ message: "You cannot manage this job" }, { status: 403 });
  }

  return null;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Job not found" }, { status: 404 });
    }

    const job = await Job.findById(id);

    if (!job) {
      return NextResponse.json({ message: "Job not found" }, { status: 404 });
    }

    return NextResponse.json(job);
  } catch {
    return NextResponse.json({ message: "Failed to fetch job" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    const denied = await getOwnedJob(req, id);
    if (denied) return denied;

    const body = await req.json();
    const updates: Record<string, unknown> = {};
    for (const field of ["title", "company", "location", "salary", "description"] as const) {
      if (body[field] !== undefined) {
        if (typeof body[field] !== "string" || !body[field].trim()) {
          return NextResponse.json({ message: `${field} is required` }, { status: 400 });
        }
        updates[field] = body[field].trim();
      }
    }
    if (body.jobType !== undefined) {
      if (!jobTypes.includes(body.jobType)) {
        return NextResponse.json({ message: "Invalid job type" }, { status: 400 });
      }
      updates.jobType = body.jobType;
    }
    if (body.requirements !== undefined) {
      if (!Array.isArray(body.requirements) ||
        !body.requirements.every((item: unknown) => typeof item === "string")) {
        return NextResponse.json({ message: "Requirements must be a list of strings" }, { status: 400 });
      }
      updates.requirements = body.requirements;
    }

    const job = await Job.findByIdAndUpdate(id, { $set: updates }, {
      new: true,
      runValidators: true,
    });
    return NextResponse.json(job);
  } catch {
    return NextResponse.json({ message: "Failed to update job" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    const denied = await getOwnedJob(req, id);
    if (denied) return denied;

    await Application.deleteMany({ jobId: id });
    await Job.findByIdAndDelete(id);
    return NextResponse.json({ message: "Job deleted successfully" });
  } catch {
    return NextResponse.json({ message: "Failed to delete job" }, { status: 500 });
  }
}