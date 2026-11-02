
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Job from "@/app/models/Job";
import { verifyToken } from "@/app/lib/auth";

const jobTypes = ["Full-time", "Part-time", "Contract", "Internship"];

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const filters: Record<string, unknown> = {};
    const query = searchParams.get("q")?.trim();
    const location = searchParams.get("location")?.trim();
    const jobType = searchParams.get("jobType")?.trim();
    const mine = searchParams.get("mine") === "true";

    if (mine) {
      const user = verifyToken(req);
      if (!user || user.role !== "recruiter") {
        return NextResponse.json({ message: "Recruiter access required" }, { status: 403 });
      }
      filters.recruiterId = user.userId;
    }

    if (query) {
      const search = new RegExp(escapeRegex(query), "i");
      filters.$or = [
        { title: search },
        { company: search },
        { location: search },
        { description: search },
        { requirements: search },
      ];
    }

    if (location) {
      filters.location = new RegExp(escapeRegex(location), "i");
    }

    if (jobType) {
      if (!jobTypes.includes(jobType)) {
        return NextResponse.json({ message: "Invalid job type" }, { status: 400 });
      }
      filters.jobType =
        jobType === "Full-time" ? { $in: ["Full-time", null] } : jobType;
    }

    const jobs = await Job.find(filters).sort({ createdAt: -1 });
    return NextResponse.json(jobs);
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch jobs" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();

    const user = verifyToken(req);

    if (!user || user.role !== "recruiter") {
      return NextResponse.json(
        { message: "Only recruiters can post jobs" },
        { status: 401 }
      );
    }

    const data = await req.json();
    const { title, company, location, salary, description, requirements, jobType } = data;

    if (
      [title, company, location, salary, description].some(
        (value) => typeof value !== "string" || !value.trim()
      ) ||
      (requirements !== undefined &&
        (!Array.isArray(requirements) ||
          !requirements.every((item: unknown) => typeof item === "string"))) ||
      (jobType !== undefined && !jobTypes.includes(jobType))
    ) {
      return NextResponse.json({ message: "Please provide valid job details" }, { status: 400 });
    }

    const job = await Job.create({
      title: title.trim(),
      company: company.trim(),
      location: location.trim(),
      salary: salary.trim(),
      description: description.trim(),
      requirements: requirements ?? [],
      jobType: jobType ?? "Full-time",
      recruiterId: user.userId,
    });

    return NextResponse.json(job, { status: 201 });
  } catch {
    return NextResponse.json(
      { message: "Failed to create job" },
      { status: 500 }
    );
  }
}
