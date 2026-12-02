
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import cloudinary from "@/app/lib/cloudinary";
import User from "@/app/models/User";
import { connectDB } from "@/app/lib/mongodb";
import { verifyToken } from "@/app/lib/auth";
import Application from "@/app/models/Application";
import Job from "@/app/models/Job";
import { isObjectIdOrHexString } from "mongoose";

export async function GET(req: Request) {
  const viewer = verifyToken(req);
  if (!viewer) return new Response("Sign in to HireHub to view this resume.", { status: 401 });

  const applicationId = new URL(req.url).searchParams.get("application");
  const isStudent = viewer.role === "student" && applicationId === null;
  const isRecruiter = viewer.role === "recruiter" && isObjectIdOrHexString(applicationId);
  if (!isStudent && !isRecruiter) return new Response("Resume not found.", { status: 404 });

  try {
    await connectDB();
    let studentId = viewer.userId;

    if (isRecruiter) {
      const application = await Application.findById(applicationId).select("jobId studentId");
      if (!application || !(await Job.exists({ _id: application.jobId, recruiterId: viewer.userId }))) {
        return new Response("Resume not found.", { status: 404 });
      }
      studentId = application.studentId.toString();
    }

    const student = await User.findOne({ _id: studentId, role: "student" }).select("resumePublicId resumeUrl");
    if (!student?.resumeUrl) return new Response("Resume not found.", { status: 404 });

    const publicId = student.resumePublicId || `hirehub/resumes/${studentId}/resume.pdf`;
    const signedUrl = cloudinary.utils.private_download_url(publicId, "", {
      resource_type: "raw",
      type: "upload",
      expires_at: Math.floor(Date.now() / 1000) + 60,
    });
    const pdf = await fetch(signedUrl, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!pdf.ok || !pdf.body || !pdf.headers.get("content-type")?.startsWith("application/pdf")) {
      await pdf.body?.cancel();
      return new Response("HireHub could not open this resume. Try again later.", { status: 502 });
    }

    return new Response(pdf.body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="resume.pdf"',
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("HireHub could not open this resume. Try again later.", { status: 502 });
  }
}

export async function POST(req: Request) {
  try {
    // 1. this will check logged in or not.
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token || !process.env.JWT_SECRET) {
      return NextResponse.json(
        { message: "Please log in first" },
        { status: 401 }
      );
    }

    let userId: string;

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
        userId: string;
      };

      userId = decoded.userId;
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      );
    }

    await connectDB();

    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    if (user.role !== "student") {
      return NextResponse.json(
        { message: "Only students can upload resumes" },
        { status: 403 }
      );
    }

    // 2. getting pdf file.
    const formData = await req.formData().catch(() => null);
    const file = formData?.get("resume");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please select a PDF file" },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { message: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    const MAX_SIZE = 5 * 1024 * 1024;

    if (file.size === 0 || file.size > MAX_SIZE) {
      return NextResponse.json(
        { message: "Choose a non-empty PDF no larger than 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      return NextResponse.json(
        { message: "Invalid PDF file" },
        { status: 400 }
      );
    }

    // 3. now im uloading pdf to cloudinary.
    const result = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            resource_type: "raw",
            public_id: `hirehub/resumes/${userId}/resume.pdf`,
            overwrite: true,
            invalidate: true,
          },
          (error, result) => {
            if (error || !result) {
              reject(error || new Error("Upload failed"));
              return;
            }

            resolve({
              secure_url: result.secure_url,
              public_id: result.public_id,
            });
          }
        )
        .end(buffer);
    });

    // 4. saving resume in mongodb.
    user.resumeUrl = result.secure_url;
    user.resumePublicId = result.public_id;
    await user.save();

    return NextResponse.json({
      message: "Resume uploaded successfully",
      resumeUrl: user.resumeUrl,
    });
  } catch (error) {
    console.error("Resume upload error:", error);

    return NextResponse.json(
      { message: "Failed to upload resume" },
      { status: 500 }
    );
  }
}
