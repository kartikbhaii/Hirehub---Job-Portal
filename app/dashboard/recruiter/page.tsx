
"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, UsersRound } from "lucide-react";
import toast from "react-hot-toast";

const jobTypes = ["Full-time", "Part-time", "Contract", "Internship"] as const;
type JobType = (typeof jobTypes)[number];
type ApplicationStatus = "Pending" | "Accepted" | "Rejected";

interface Job {
  _id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  description: string;
  requirements: string[];
  jobType?: JobType;
}

interface Applicant {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  bio?: string;
  education?: { degree?: string; college?: string; graduationYear?: string };
  experience?: { company: string; position: string; duration: string; description: string }[];
  skills?: string[];
  resumeUrl?: string;
}

interface Application {
  _id: string;
  status: ApplicationStatus;
  createdAt: string;
  jobId: { _id: string; title: string } | null;
  studentId: Applicant | null;
}

export default function RecruiterDashboard() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const { data: session } = await axios.get("/api/auth/me");
        if (session.role !== "recruiter") {
          router.replace(session.role === "student" ? "/dashboard/student" : "/login");
          return;
        }
        const [jobsResponse, applicationsResponse] = await Promise.all([
          axios.get<Job[]>("/api/jobs", { params: { mine: "true" } }),
          axios.get<Application[]>("/api/applications"),
        ]);
        if (active) {
          setJobs(jobsResponse.data);
          setApplications(applicationsResponse.data);
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          router.replace("/login");
        } else if (active) {
          toast.error("Failed to load your recruiter dashboard");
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

  async function updateStatus(applicationId: string, status: ApplicationStatus) {
    try {
      await axios.patch(`/api/applications/${applicationId}`, { status });
      setApplications((current) =>
        current.map((application) =>
          application._id === applicationId ? { ...application, status } : application
        )
      );
      toast.success("Application status updated");
    } catch (error) {
      toast.error(
        axios.isAxiosError(error)
          ? error.response?.data?.message || "Failed to update status"
          : "Failed to update status"
      );
    }
  }

  async function updateJob(job: Job, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const requirements = String(formData.get("requirements") || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      const { data } = await axios.patch<Job>(`/api/jobs/${job._id}`, {
        title: formData.get("title"),
        company: formData.get("company"),
        location: formData.get("location"),
        salary: formData.get("salary"),
        description: formData.get("description"),
        jobType: formData.get("jobType"),
        requirements,
      });
      setJobs((current) => current.map((item) => (item._id === job._id ? data : item)));
      toast.success("Job updated successfully");
    } catch (error) {
      toast.error(
        axios.isAxiosError(error)
          ? error.response?.data?.message || "Failed to update job"
          : "Failed to update job"
      );
    }
  }

  async function deleteJob(jobId: string) {
    if (!window.confirm("Delete this job and all its applications?")) return;
    try {
      await axios.delete(`/api/jobs/${jobId}`);
      setJobs((current) => current.filter((job) => job._id !== jobId));
      setApplications((current) => current.filter((application) => application.jobId?._id !== jobId));
      toast.success("Job deleted successfully");
    } catch (error) {
      toast.error(
        axios.isAxiosError(error)
          ? error.response?.data?.message || "Failed to delete job"
          : "Failed to delete job"
      );
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-[#EFF5F9] p-10 text-center">Loading dashboard...</main>;
  }

  return (
    <main className="min-h-screen bg-[#EFF5F9] px-4 py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="flex flex-col justify-between gap-4 rounded-xl bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-700">Recruiter dashboard</p>
            <h1 className="mt-1 text-3xl font-semibold text-gray-800">Manage your jobs</h1>
            <p className="mt-1 text-gray-500">Review applicants and keep your job listings up to date.</p>
          </div>
          <Link href="/dashboard/recruiter/post-job" className="w-fit rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
            Post a job
          </Link>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <a href="#my-jobs" className="flex items-center gap-4 rounded-xl bg-white p-5 shadow-sm hover:border-blue-200">
            <BriefcaseBusiness className="text-blue-600" />
            <span><strong className="block text-gray-800">{jobs.length}</strong><span className="text-sm text-gray-500">Posted jobs</span></span>
          </a>
          <a href="#applicants" className="flex items-center gap-4 rounded-xl bg-white p-5 shadow-sm hover:border-blue-200">
            <UsersRound className="text-blue-600" />
            <span><strong className="block text-gray-800">{applications.length}</strong><span className="text-sm text-gray-500">Applications received</span></span>
          </a>
        </div>

        <section id="my-jobs" className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">Your job postings</h2>
          {jobs.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">
              No jobs posted yet. Create your first job to start receiving applications.
            </div>
          ) : jobs.map((job) => {
            const jobApplications = applications.filter((application) => application.jobId?._id === job._id);
            return (
              <article key={job._id} className="space-y-5 rounded-xl bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">{job.title}</h3>
                    <p className="text-sm text-gray-600">{job.company} · {job.location} · {job.jobType || "Full-time"}</p>
                    <p className="mt-1 text-sm text-gray-500">{jobApplications.length} applicant{jobApplications.length === 1 ? "" : "s"}</p>
                  </div>
                  <button type="button" onClick={() => deleteJob(job._id)} className="w-fit text-sm font-medium text-red-600 hover:underline">
                    Delete job
                  </button>
                </div>

                <details className="rounded-lg border border-gray-100 p-4">
                  <summary className="cursor-pointer font-medium text-blue-700">Edit job details</summary>
                  <form onSubmit={(event) => void updateJob(job, event)} className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-sm text-gray-600">Title<input name="title" defaultValue={job.title} required className="mt-1 w-full rounded border border-gray-200 px-3 py-2" /></label>
                    <label className="text-sm text-gray-600">Company<input name="company" defaultValue={job.company} required className="mt-1 w-full rounded border border-gray-200 px-3 py-2" /></label>
                    <label className="text-sm text-gray-600">Location<input name="location" defaultValue={job.location} required className="mt-1 w-full rounded border border-gray-200 px-3 py-2" /></label>
                    <label className="text-sm text-gray-600">Salary<input name="salary" defaultValue={job.salary} required className="mt-1 w-full rounded border border-gray-200 px-3 py-2" /></label>
                    <label className="text-sm text-gray-600">Job type<select name="jobType" defaultValue={job.jobType || "Full-time"} className="mt-1 w-full rounded border border-gray-200 px-3 py-2">{jobTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
                    <label className="text-sm text-gray-600">Requirements (comma-separated)<input name="requirements" defaultValue={job.requirements.join(", ")} className="mt-1 w-full rounded border border-gray-200 px-3 py-2" /></label>
                    <label className="text-sm text-gray-600 sm:col-span-2">Description<textarea name="description" defaultValue={job.description} required rows={3} className="mt-1 w-full rounded border border-gray-200 px-3 py-2" /></label>
                    <button className="w-fit rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">Save changes</button>
                  </form>
                </details>

                <section id="applicants" className="space-y-3">
                  <h4 className="font-semibold text-gray-800">Applicants</h4>
                  {jobApplications.length === 0 ? (
                    <p className="text-sm text-gray-500">No applications received yet.</p>
                  ) : jobApplications.map((application) => (
                    <div key={application._id} className="rounded-lg border border-gray-100 p-4">
                      {application.studentId ? (
                        <>
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <p className="font-medium text-gray-800">{application.studentId.name}</p>
                              <a href={`mailto:${application.studentId.email}`} className="text-sm text-blue-600 hover:underline">{application.studentId.email}</a>
                              <p className="mt-1 text-xs text-gray-400">Applied {new Date(application.createdAt).toLocaleDateString()}</p>
                            </div>
                            <label className="text-sm text-gray-600">
                              Status
                              <select
                                value={application.status}
                                onChange={(event) => void updateStatus(application._id, event.target.value as ApplicationStatus)}
                                className="ml-2 rounded border border-gray-200 px-2 py-1"
                              >
                                <option>Pending</option><option>Accepted</option><option>Rejected</option>
                              </select>
                            </label>
                          </div>
                          <details className="mt-3 text-sm">
                            <summary className="cursor-pointer text-blue-700">View applicant details</summary>
                            <div className="mt-3 space-y-1 text-gray-600">
                              {application.studentId.phone && <p>Phone: {application.studentId.phone}</p>}
                              {application.studentId.location && <p>Location: {application.studentId.location}</p>}
                              {application.studentId.bio && <p>{application.studentId.bio}</p>}
                              {application.studentId.education?.degree && <p>Education: {application.studentId.education.degree}{application.studentId.education.college ? `, ${application.studentId.education.college}` : ""}{application.studentId.education.graduationYear ? ` (${application.studentId.education.graduationYear})` : ""}</p>}
                              {application.studentId.skills?.length ? <p>Skills: {application.studentId.skills.join(", ")}</p> : null}
                              {application.studentId.experience?.map((experience, index) => (
                                <p key={`${experience.company}-${index}`}>Experience: {experience.position} at {experience.company} ({experience.duration})</p>
                              ))}
                              {application.studentId.resumeUrl ? (
                                <a href={`/api/profile/resume?application=${application._id}`} target="_blank" rel="noopener noreferrer" className="inline-block pt-1 font-medium text-blue-600 hover:underline">View resume</a>
                              ) : <p>No resume uploaded.</p>}
                            </div>
                          </details>
                        </>
                      ) : <p className="text-sm text-gray-500">Applicant profile is unavailable.</p>}
                    </div>
                  ))}
                </section>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}