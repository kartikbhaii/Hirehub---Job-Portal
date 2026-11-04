
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import cloudinary from "@/app/lib/cloudinary";
import User from "@/app/models/User";
import { connectDB } from "@/app/lib/mongodb";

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
    const formData = await req.formData();
    const file = formData.get("resume");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please select a PDF file" },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { message: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    const MAX_SIZE = 5 * 1024 * 1024;

    if (file.size === 0 || file.size > MAX_SIZE) {
      return NextResponse.json(
        { message: "PDF must be smaller than 5 MB" },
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
