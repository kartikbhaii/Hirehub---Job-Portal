
"use client";

import { useEffect, useState } from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import SearchBar from "../components/SearchBar";
import Link from "next/link";
import Image from "next/image";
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
          <p className="text-gray-500">
            Find your next opportunity today
          </p>
        </section>

        <section>
          <SearchBar
            query={query}
            location={location}
            jobType={jobType}
            onQueryChange={(value) => {
              setLoading(true);
              setQuery(value);
            }}
            onLocationChange={(value) => {
              setLoading(true);
              setLocation(value);
            }}
            onJobTypeChange={(value) => {
              setLoading(true);
              setJobType(value);
            }}
          />
        </section>

        <section className="mt-10">
          {loading ? (
            <p className="text-center text-gray-500">Loading jobs...</p>
          ) : jobs.length === 0 ? (
            <p className="text-center text-gray-500">
              No jobs available yet.
            </p>
          ) : (
            jobs.map((job) => (
              <div
                key={job._id}
                className="m-6 rounded bg-white p-4 text-gray-500"
              >
                <div className="flex justify-between items-center">
                  <div className="w-3/12">
                    <h2 className="font-semibold text-[#155DFC]">
                      {job.title}
                    </h2>
                    <p className="text-md">{job.company}</p>
                  </div>

                  <div className="flex justify-between items-center gap-6 w-7/12 text-gray-600">
                    <Image
                      src="/location.png"
                      alt="Location"
                      width={15}
                      height={15}
                      className="-mr-4"
                    />
                    <p>{job.location}</p>

                    <Image
                      src="/money.png"
                      alt="Salary"
                      width={15}
                      height={15}
                      className="-mr-4"
                    />
                    <p>{job.salary}</p>
                    <p className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700">
                      {job.jobType || "Full-time"}
                    </p>

                    <Link
                      href={`/jobs/${job._id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded cursor-pointer"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
};

export default function Jobs() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#EFF5F9] p-10 text-center">Loading jobs...</main>}>
      <JobsContent />
    </Suspense>
  );
}
