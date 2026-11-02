import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { verifyToken } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/mongodb";
import Application from "@/app/models/Application";
import Job from "@/app/models/Job";

const applicationStatuses = ["Pending", "Accepted", "Rejected"];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = verifyToken(req);
    if (!user || user.role !== "recruiter") {
      return NextResponse.json({ message: "Only recruiters can update application status" }, { status: 403 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Application not found" }, { status: 404 });
    }

    const { status } = await req.json();
    if (!applicationStatuses.includes(status)) {
      return NextResponse.json({ message: "Invalid application status" }, { status: 400 });
    }

    await connectDB();
    const application = await Application.findById(id);
    if (!application) {
      return NextResponse.json({ message: "Application not found" }, { status: 404 });
    }

    const job = await Job.findById(application.jobId).select("recruiterId");
    if (!job || job.recruiterId.toString() !== user.userId) {
      return NextResponse.json({ message: "You cannot update this application" }, { status: 403 });
    }

    application.status = status;
    await application.save();
    return NextResponse.json(application);
  } catch {
    return NextResponse.json({ message: "Failed to update application status" }, { status: 500 });
  }
}
