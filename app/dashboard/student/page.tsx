"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, MapPin, UserRound } from "lucide-react";
import toast from "react-hot-toast";

interface StudentProfile {
  name: string;
  email: string;
  location?: string;
  phone?: string;
  bio?: string;
  education?: {
    degree?: string;
    college?: string;
    graduationYear?: string;
  };
}

interface AppliedJob {
  _id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  jobType?: string;
}

interface Application {
  _id: string;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: string;
  jobId: AppliedJob | null;
}

const statusClass: Record<Application["status"], string> = {
  Pending: "bg-amber-100 text-amber-800",
  Accepted: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-800",
};

export default function StudentDashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const { data: session } = await axios.get("/api/auth/me");
        if (session.role !== "student") {
          router.replace(session.role === "recruiter" ? "/dashboard/recruiter" : "/login");
          return;
        }

        const [profileResponse, applicationsResponse] = await Promise.all([
          axios.get<StudentProfile>("/api/profile"),
          axios.get<Application[]>("/api/applications"),
        ]);
        if (active) {
          setProfile(profileResponse.data);
          setApplications(applicationsResponse.data);
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          router.replace("/login");
        } else if (active) {
          toast.error("Failed to load your dashboard");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return <main className="min-h-screen bg-[#EFF5F9] p-10 text-center">Loading dashboard...</main>;
  }

  return (
    <main className="min-h-screen bg-[#EFF5F9] px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <section className="flex flex-col justify-between gap-4 rounded-xl bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-700">Student dashboard</p>
            <h1 className="mt-1 text-3xl font-semibold text-gray-800">
              Welcome, {profile?.name || "Student"}
            </h1>
            <p className="mt-1 text-gray-500">Keep track of your profile and job applications.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/jobs" className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
              Browse jobs
            </Link>
            <Link href="/my-profile" className="rounded-lg border border-blue-200 px-4 py-2 text-blue-700 hover:bg-blue-50">
              Edit profile
            </Link>
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
          <section className="h-fit space-y-4 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <UserRound size={20} className="text-blue-600" /> My profile
            </h2>
            {profile ? (
              <>
                <p className="font-medium text-gray-800">{profile.name}</p>
                <p className="break-all text-sm text-gray-500">{profile.email}</p>
                <p className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin size={16} /> {profile.location || "Add your location"}
                </p>
                {profile.education?.degree && (
                  <p className="text-sm text-gray-600">
                    {profile.education.degree}
                    {profile.education.college ? ` · ${profile.education.college}` : ""}
                  </p>
                )}
                {profile.bio && <p className="text-sm leading-relaxed text-gray-500">{profile.bio}</p>}
              </>
            ) : (
              <p className="text-sm text-gray-500">Profile information is unavailable.</p>
            )}
          </section>

          <section className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                <BriefcaseBusiness size={20} className="text-blue-600" />
                My applications
              </h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700">
                {applications.length} applied
              </span>
            </div>

            {applications.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-200 p-6 text-center">
                <p className="text-gray-600">You haven&apos;t applied to any jobs yet.</p>
                <Link href="/jobs" className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline">
                  Explore open jobs
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map((application) => (
                  <article key={application._id} className="rounded-lg border border-gray-100 p-4">
                    {application.jobId ? (
                      <>
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div>
                            <Link href={`/jobs/${application.jobId._id}`} className="font-semibold text-blue-700 hover:underline">
                              {application.jobId.title}
                            </Link>
                            <p className="mt-1 text-sm text-gray-600">{application.jobId.company}</p>
                            <p className="mt-1 text-sm text-gray-500">
                              {application.jobId.location} · {application.jobId.jobType || "Full-time"}
                            </p>
                          </div>
                          <span className={`w-fit rounded-full px-3 py-1 text-sm font-medium ${statusClass[application.status]}`}>
                            {application.status}
                          </span>
                        </div>
                        <p className="mt-3 text-xs text-gray-400">
                          Applied {new Date(application.createdAt).toLocaleDateString()}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">This job posting is no longer available.</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}