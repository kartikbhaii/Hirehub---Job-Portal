"use client";
import axios from "axios";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import JobChat from "./JobChat";
import { usePathname } from "next/navigation";

const Header = () => {
  const pathName = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState<"student" | "recruiter" | null>(null);
  const router = useRouter();

  useEffect(() => {
    axios
      .get<{ role: "student" | "recruiter" }>("/api/auth/me")
      .then(({ data }) => {
        setIsLoggedIn(true);
        setRole(data.role);
      })
      .catch(() => {
        setIsLoggedIn(false);
        setRole(null);
      });
  }, [pathName])

  const handleLogout = async () => {
  try {
    await axios.post("/api/auth/logout");
    setIsLoggedIn(false);
    setRole(null);
    toast.success("Logout successful!");
    router.push("/");
    router.refresh();
  } catch {
    toast.error("Logout failed");
  }
};

  return (
    <header className="grid w-full grid-cols-[auto_1fr] items-center gap-x-2 gap-y-3 border-b border-gray-300 px-4 py-3 lg:flex lg:justify-between lg:gap-6 lg:p-6">
        <div className="contents lg:flex lg:items-center">
          <Link href="/">
            <Image
              src="/logo-hirehub.png"
              alt="HireHub-logo"
              width={150}
              height={50}
              className="h-auto w-20 sm:w-32"
              loading="eager"
            />
          </Link>

          <nav className="col-span-2 row-start-2 lg:ml-8">
            <ul className="flex justify-center gap-6 text-[#525252]">
              <li className="hover:text-blue-800">
                <Link href="/">Home</Link>
              </li>
              <li className="hover:text-blue-800">
                <Link href="/jobs">Jobs</Link>
              </li>
              <li className="hover:text-blue-800">
                <Link href="/about">About</Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 text-sm text-[#454545] sm:gap-4 sm:text-base">
          {!isLoggedIn ? (
            <>
              <Link href="/login" className="cursor-pointer text-[#454545] p-1.5 hover:text-blue-800">
                Login
              </Link>

              <div className="h-8 border-l border-gray-200" />

              <Link href="/signup" className="cursor-pointer bg-blue-800 p-1.5 rounded-lg text-white">
                Signup
              </Link>
            </>
          ) : (
            <>
              {role && (
                <Link
                  href={role === "student" ? "/dashboard/student" : "/dashboard/recruiter"}
                  className="text-[#454545] hover:text-blue-800"
                >
                  Dashboard
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="cursor-pointer bg-blue-800 hover:bg-blue-900 p-1.5 px-4 rounded-lg text-white"
              >
                Logout
              </button>
            </>
          )}
          <JobChat />
        </div>
    </header>
  );
};

export default Header;
