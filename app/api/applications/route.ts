import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { verifyToken } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/mongodb";
import Application from "@/app/models/Application";
import Job from "@/app/models/Job";

export async function GET(req: Request) {
  try {
    const user = verifyToken(req);
    if (!user) {
      return NextResponse.json({ message: "Please log in first" }, { status: 401 });
    }
    await connectDB();

    if (user.role === "student") {
      const applications = await Application.find({ studentId: user.userId })
        .populate("jobId", "title company location salary jobType")
        .sort({ createdAt: -1 });
      return NextResponse.json(applications);
    }

    if (user.role === "recruiter") {
      const jobIds = await Job.distinct("_id", { recruiterId: user.userId });
      const applications = await Application.find({ jobId: { $in: jobIds } })
        .populate("jobId", "title company location jobType")
        .populate(
          "studentId",
          "name email phone location bio education experience skills resumeUrl"
        )
        .sort({ createdAt: -1 });
      return NextResponse.json(applications);
    }

    return NextResponse.json({ message: "Invalid account role" }, { status: 403 });
  } catch {
    return NextResponse.json({ message: "Failed to fetch applications" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = verifyToken(req);
    if (!user || user.role !== "student") {
      return NextResponse.json({ message: "Only students can apply for jobs" }, { status: 403 });
    }

    const { jobId } = await req.json();
    if (typeof jobId !== "string" || !mongoose.Types.ObjectId.isValid(jobId)) {
      return NextResponse.json({ message: "A valid job is required" }, { status: 400 });
    }

    await connectDB();
    const jobExists = await Job.exists({ _id: jobId });
    if (!jobExists) {
      return NextResponse.json({ message: "Job not found" }, { status: 404 });
    }

    if (await Application.exists({ studentId: user.userId, jobId })) {
      return NextResponse.json({ message: "You have already applied for this job" }, { status: 409 });
    }

    try {
      const application = await Application.create({
        studentId: user.userId,
        jobId,
      });
      return NextResponse.json(application, { status: 201 });
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === 11000
      ) {
        return NextResponse.json(
          { message: "You have already applied for this job" },
          { status: 409 }
        );
      }
      throw error;
    }
  } catch {
    return NextResponse.json({ message: "Failed to submit application" }, { status: 500 });
  }
}
