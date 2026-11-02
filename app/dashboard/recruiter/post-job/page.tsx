"use client";

import axios from "axios";
import { BriefcaseBusiness } from "lucide-react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PostJobPage() {
    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);
    const [authorized, setAuthorized] = useState(false);

    useEffect(() => {
        axios
            .get("/api/auth/me")
            .then(({ data }) => {
                if (data.role === "recruiter") {
                    setAuthorized(true);
                } else {
                    router.replace(data.role === "student" ? "/dashboard/student" : "/login");
                }
            })
            .catch((error) => {
                if (axios.isAxiosError(error) && error.response?.status === 401) {
                    router.replace("/login");
                    return;
                }
                toast.error("Unable to verify your account");
            });
    }, [router]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);

        const job = {
            title: formData.get("title"),
            company: formData.get("company"),
            location: formData.get("location"),
            salary: formData.get("salary"),
            description: formData.get("description"),
            jobType: formData.get("jobType"),
            requirements: String(formData.get("requirements"))
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean),
        }

        try {
            setSubmitting(true);
            await axios.post("/api/jobs", job);
            toast.success("Job posted successfully!");
            router.push("/dashboard/recruiter");
        } catch (error) {
            toast.error(
                axios.isAxiosError(error)
                    ? error.response?.data?.message || "Failed to post job"
                    : "Failed to post job"
            );
        } finally {
            setSubmitting(false);
        }
    }

    if (!authorized) {
        return <main className="min-h-screen bg-[#EFF5F9] p-10 text-center">Checking access...</main>;
    }

    return (
        <main className="bg-[#EFF5F9] w-screen min-h-screen py-6">
            <div className="bg-white w-[50%] mx-auto rounded-lg shadow-lg">
                <div className="w-[90%] mx-auto">
                    <div className="pt-3 flex gap-2 items-center rounded-lg">
                        <div className="p-2 bg-blue-100 rounded-lg text-blue-700">
                            <BriefcaseBusiness size={30} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-semibold">Post a Job</h1>
                            <p className="text-sm text-gray-400">
                                Fill in the details below to create your job listing
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="flex flex-col">
                        <label className="mt-6 mb-2 font-semibold">Job Title</label>
                        <div className="flex items-center rounded-md border border-gray-300 w-full h-10 text-slate-700">
                            <input
                                name="title"
                                type="text"
                                required
                                placeholder="e.g Full Stack Developer"
                                className="ml-2 w-[90%] h-10 outline-none"
                            />
                        </div>

                        <label className="mt-6 mb-2 font-semibold">Company Name</label>
                        <div className="flex items-center rounded-md border border-gray-300 w-full h-10 text-slate-700">
                            <input
                                name="company"
                                type="text"
                                required
                                placeholder="e.g Google"
                                className="ml-2 w-[90%] h-10 outline-none"
                            />
                        </div>

                        <label className="mt-6 mb-2 font-semibold">Location</label>
                        <div className="flex items-center rounded-md border border-gray-300 w-full h-10 text-slate-700">
                            <input
                                name="location"
                                type="text"
                                required
                                placeholder="e.g Bengaluru"
                                className="ml-2 w-[90%] h-10 outline-none"
                            />
                        </div>

                        <label className="mt-6 mb-2 font-semibold">Salary</label>
                        <div className="flex items-center rounded-md border border-gray-300 w-full h-10 text-slate-700">
                            <input
                                name="salary"
                                type="text"
                                required
                                placeholder="e.g ₹40000 - ₹60000"
                                className="ml-2 w-[90%] h-10 outline-none"
                            />
                        </div>

                        <label className="mt-6 mb-2 font-semibold">Job Type</label>
                        <select
                            name="jobType"
                            defaultValue="Full-time"
                            className="h-10 rounded-md border border-gray-300 px-2 text-slate-700"
                        >
                            <option>Full-time</option>
                            <option>Part-time</option>
                            <option>Contract</option>
                            <option>Internship</option>
                        </select>

                        <label className="mt-6 mb-2 font-semibold">Job Description</label>
                        <div className="flex items-center rounded-md border border-gray-300 w-full text-slate-700">
                            <textarea
                                name="description"
                                required
                                placeholder="Describe something about the role..."
                                rows={4}
                                className="ml-2 w-[95%] py-2 outline-none"
                            />
                        </div>

                        <label className="mt-6 mb-2 font-semibold">Requirement</label>
                        <div className="flex items-center rounded-md border border-gray-300 w-full h-10 text-slate-700">
                            <input
                                name="requirements"
                                type="text"
                                required
                                placeholder="e.g Javascript, React, Nextjs..."
                                className="ml-2 w-[90%] h-10 outline-none"
                            />
                        </div>

                        <div className="flex items-center justify-center mt-8 mb-6">
                            <button
                                type="submit"
                                disabled={submitting}
                                className="cursor-pointer w-[80%] h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-md disabled:opacity-60"
                            >
                                {submitting ? "Posting..." : "Post Job"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </main>
    )
}
