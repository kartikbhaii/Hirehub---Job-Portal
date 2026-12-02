"use client";

import { useEffect, useState } from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import SearchBar from "../components/SearchBar";
import Link from "next/link";
import { ArrowRight, Banknote, MapPin } from "lucide-react";
import toast from "react-hot-toast";

interface Job {
  _id: string;
  title: string;
  company: string;
  location: string;
  jobType: string;
  salary: string;
  description: string;
  requirements: string[];
}

const JobsContent = () => {
  const searchParams = useSearchParams();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [jobType, setJobType] = useState(searchParams.get("jobType") || "");

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get<Job[]>("/api/jobs", {
        params: {
          q: query || undefined,
          location: location || undefined,
          jobType: jobType || undefined,
        },
        signal: controller.signal,
      })
      .then(({ data }) => setJobs(data))
      .catch((error) => {
        if (!axios.isCancel(error)) {
          toast.error(error.response?.data?.message || "Failed to load jobs");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [query, location, jobType]);

  return (
    <main className="min-h-screen bg-[#EFF5F9]">
      <div className="w-10/12 mx-auto">
        <section className="justify-center items-center text-center p-10">
          <h1 className="text-4xl font-semibold text-[#39393c]">
            Explore Jobs
          </h1>
          <p className="text-gray-500">Find your next opportunity today</p>
        </section>

        <section>
          <SearchBar
            query={query}
            onQueryChange={(value) => {
              setLoading(true);
              setQuery(value);
            }}
          />
        </section>

        <section className="mx-auto mt-8 max-w-6xl space-y-3 pb-10">
          {loading ? (
            <p className="text-center text-gray-500">Loading jobs...</p>
          ) : jobs.length === 0 ? (
            <p className="text-center text-gray-500">No jobs available yet.</p>
          ) : (
            jobs.map((job) => (
              <article
                key={job._id}
                className="grid items-center gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] lg:gap-6"
              >
                <div className="min-w-0">
                  <h2 className="wrap-break-word text-lg leading-snug font-semibold text-slate-900">
                    {job.title}
                  </h2>
                  <p className="mt-1 wrap-break-word text-sm text-slate-600">
                    {job.company}
                  </p>
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700 sm:col-start-1 sm:row-start-2 lg:col-start-2 lg:row-start-1 lg:grid lg:grid-cols-2">
                  <div className="inline-flex min-w-0 items-start gap-2">
                    <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-500" />
                    <p className="min-w-0 wrap-break-word">
                      <span className="sr-only">Location: </span>
                      {job.location}
                    </p>
                  </div>

                  <div className="inline-flex min-w-0 items-start gap-2">
                    <Banknote aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-500" />
                    <p className="min-w-0 wrap-break-word">
                      <span className="sr-only">Salary: </span>
                      {job.salary}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/jobs/${job._id}`}
                  className="inline-flex w-fit items-center gap-2 rounded-lg bg-blue-50 px-3.5 py-2 text-sm font-medium whitespace-nowrap text-blue-700 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:col-start-2 sm:row-span-2 sm:row-start-1 lg:col-start-3 lg:row-span-1"
                >
                  View Details
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
};

export default function Jobs() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#EFF5F9] p-10 text-center">
          Loading jobs...
        </main>
      }
    >
      <JobsContent />
    </Suspense>
  );
}
