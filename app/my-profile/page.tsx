"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
    UserRound,
    GraduationCap,
    BriefcaseBusiness,
    FileText,
    Pencil,
    Save,
} from "lucide-react";

interface Profile {
    name: string;
    email: string;
    phone: string;
    location: string;
    bio: string;
    education: {
        degree: string;
        college: string;
        graduationYear: string;
    };
    experience: {
        company: string;
        position: string;
        duration: string;
        description: string;
    }[];
    skills: string[];
    resumeUrl: string;
}

export default function MyProfile() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [skillsInput, setSkillsInput] = useState("");
    const [uploadingResume, setUploadingResume] = useState(false);

    useEffect(() => {
        axios
            .get("/api/profile")
            .then(({ data }) => {
                setProfile(data);
                setSkillsInput((data.skills || []).join(", "));
            })
            .catch(() => toast.error("Failed to load profile"))
            .finally(() => setLoading(false));
    }, []);

    const updateField = (field: string, value: string) => {
        setProfile((prev) => {
            if (!prev) return prev;
            return { ...prev, [field]: value };
        });
    };

    const saveProfile = async () => {
        if (!profile) return;

        try {
            setSaving(true);

            const payload = {
                name: profile.name,
                phone: profile.phone,
                location: profile.location,
                bio: profile.bio,
                education: profile.education,
                experience: profile.experience,
                skills: skillsInput
                    .split(",")
                    .map((skill) => skill.trim())
                    .filter(Boolean),
            };

            const { data } = await axios.patch("/api/profile", payload);

            setProfile(data.user);
            setSkillsInput((data.user.skills || []).join(", "));
            setEditing(false);
            toast.success("Profile updated successfully");
        } catch {
            toast.error("Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const uploadResume = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const fileInput = event.currentTarget;
        const file = fileInput.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("resume", file);

        try {
            setUploadingResume(true);
            const { data } = await axios.post("/api/profile/resume", formData);
            setProfile((current) =>
                current ? { ...current, resumeUrl: data.resumeUrl } : current
            );
            toast.success("Resume uploaded successfully");
        } catch (error) {
            toast.error(
                axios.isAxiosError(error)
                    ? error.response?.data?.message || "Failed to upload resume"
                    : "Failed to upload resume"
            );
        } finally {
            setUploadingResume(false);
            fileInput.value = "";
        }
    };

    if (loading) {
        return <p className="p-10 text-center">Loading profile...</p>;
    }

    if (!profile) {
        return (
            <p className="p-10 text-center">
                Please log in to view your profile.
            </p>
        );
    }

    const inputClass =
        "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500";

    return (
        <main className="min-h-screen bg-[#EFF5F9] px-4 py-10">
            <div className="mx-auto max-w-3xl space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-semibold text-gray-800">
                            My Profile
                        </h1>
                        <p className="mt-1 text-sm text-gray-500">
                            Manage your professional information
                        </p>
                    </div>

                    <button
                        onClick={() =>
                            editing ? saveProfile() : setEditing(true)
                        }
                        disabled={saving}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                        {editing ? <Save size={17} /> : <Pencil size={17} />}
                        {saving ? "Saving..." : editing ? "Save" : "Edit Profile"}
                    </button>
                </div>

                <section className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                            <UserRound size={30} />
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold text-gray-800">
                                {profile.name}
                            </h2>
                            <p className="text-sm text-gray-500">{profile.email}</p>
                        </div>
                    </div>
                </section>

                <section className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-800">
                        <UserRound size={19} className="text-blue-600" />
                        Personal Information
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="text-sm text-gray-600">
                            Full Name
                            <input
                                className={`${inputClass} mt-1`}
                                value={profile.name}
                                disabled={!editing}
                                onChange={(e) => updateField("name", e.target.value)}
                            />
                        </label>

                        <label className="text-sm text-gray-600">
                            Email
                            <input
                                className={`${inputClass} mt-1 bg-gray-50`}
                                value={profile.email}
                                disabled
                            />
                        </label>

                        <label className="text-sm text-gray-600">
                            Phone
                            <input
                                className={`${inputClass} mt-1`}
                                value={profile.phone || ""}
                                disabled={!editing}
                                onChange={(e) => updateField("phone", e.target.value)}
                            />
                        </label>

                        <label className="text-sm text-gray-600">
                            Location
                            <input
                                className={`${inputClass} mt-1`}
                                value={profile.location || ""}
                                disabled={!editing}
                                onChange={(e) => updateField("location", e.target.value)}
                            />
                        </label>
                    </div>

                    <label className="block text-sm text-gray-600">
                        About Me
                        <textarea
                            className={`${inputClass} mt-1`}
                            rows={3}
                            value={profile.bio || ""}
                            disabled={!editing}
                            onChange={(e) => updateField("bio", e.target.value)}
                        />
                    </label>
                </section>

                <section className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-800">
                        <GraduationCap size={20} className="text-blue-600" />
                        Education
                    </h2>

                    <input
                        className={inputClass}
                        placeholder="Degree (e.g. B.Tech)"
                        value={profile.education?.degree || ""}
                        disabled={!editing}
                        onChange={(e) =>
                            setProfile({
                                ...profile,
                                education: {
                                    ...profile.education,
                                    degree: e.target.value,
                                    college: profile.education?.college || "",
                                    graduationYear: profile.education?.graduationYear || "",
                                },
                            })
                        }
                    />

                    <input
                        className={inputClass}
                        placeholder="College / University"
                        value={profile.education?.college || ""}
                        disabled={!editing}
                        onChange={(e) =>
                            setProfile({
                                ...profile,
                                education: {
                                    ...profile.education,
                                    degree: profile.education?.degree || "",
                                    college: e.target.value,
                                    graduationYear: profile.education?.graduationYear || "",
                                },
                            })
                        }
                    />

                    <input
                        className={inputClass}
                        placeholder="Graduation year"
                        value={profile.education?.graduationYear || ""}
                        disabled={!editing}
                        onChange={(e) =>
                            setProfile({
                                ...profile,
                                education: {
                                    ...profile.education,
                                    degree: profile.education?.degree || "",
                                    college: profile.education?.college || "",
                                    graduationYear: e.target.value,
                                },
                            })
                        }
                    />
                </section>

                <section className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-800">
                        <BriefcaseBusiness size={20} className="text-blue-600" />
                        Experience
                    </h2>

                    {profile.experience?.map((exp, index) => (
                        <div key={index} className="space-y-3 rounded-lg border border-gray-100 p-4">
                            <input
                                className={inputClass}
                                placeholder="Job title"
                                value={exp.position}
                                disabled={!editing}
                                onChange={(e) => {
                                    const experience = [...profile.experience];
                                    experience[index] = {
                                        ...experience[index],
                                        position: e.target.value,
                                    };
                                    setProfile({ ...profile, experience });
                                }}
                            />

                            <input
                                className={inputClass}
                                placeholder="Company"
                                value={exp.company}
                                disabled={!editing}
                                onChange={(e) => {
                                    const experience = [...profile.experience];
                                    experience[index] = {
                                        ...experience[index],
                                        company: e.target.value,
                                    };
                                    setProfile({ ...profile, experience });
                                }}
                            />

                            <input
                                className={inputClass}
                                placeholder="Duration (e.g. 3 months)"
                                value={exp.duration}
                                disabled={!editing}
                                onChange={(e) => {
                                    const experience = [...profile.experience];
                                    experience[index] = {
                                        ...experience[index],
                                        duration: e.target.value,
                                    };
                                    setProfile({ ...profile, experience });
                                }}
                            />

                            <textarea
                                className={inputClass}
                                placeholder="Description"
                                rows={2}
                                value={exp.description}
                                disabled={!editing}
                                onChange={(e) => {
                                    const experience = [...profile.experience];
                                    experience[index] = {
                                        ...experience[index],
                                        description: e.target.value,
                                    };
                                    setProfile({ ...profile, experience });
                                }}
                            />

                            {editing && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setProfile({
                                            ...profile,
                                            experience: profile.experience.filter(
                                                (_, i) => i !== index
                                            ),
                                        })
                                    }
                                    className="text-sm text-red-600 hover:underline"
                                >
                                    Remove experience
                                </button>
                            )}
                        </div>
                    ))}

                    {editing && (
                        <button
                            type="button"
                            onClick={() =>
                                setProfile({
                                    ...profile,
                                    experience: [
                                        ...(profile.experience || []),
                                        {
                                            company: "",
                                            position: "",
                                            duration: "",
                                            description: "",
                                        },
                                    ],
                                })
                            }
                            className="text-sm font-medium text-blue-600 hover:underline"
                        >
                            + Add Experience
                        </button>
                    )}
                </section>

                <section className="space-y-3 rounded-xl bg-white p-6 shadow-sm">
                    <h2 className="font-semibold text-gray-800">Skills</h2>
                    <input
                        className={inputClass}
                        placeholder="React, JavaScript, Node.js"
                        value={skillsInput}
                        disabled={!editing}
                        onChange={(e) => setSkillsInput(e.target.value)}
                    />
                    <p className="text-xs text-gray-400">
                        Separate skills with commas.
                    </p>
                </section>

                <section className="space-y-3 rounded-xl bg-white p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-800">
                        <FileText size={20} className="text-blue-600" />
                        My Resume
                    </h2>

                    {profile.resumeUrl ? (
                        <a
                            href={profile.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-blue-600 hover:underline"
                        >
                            View uploaded resume
                        </a>
                    ) : (
                        <p className="text-sm text-gray-500">
                            No resume uploaded yet.
                        </p>
                    )}

                    <label className="inline-flex cursor-pointer items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                        {uploadingResume ? "Uploading..." : profile.resumeUrl ? "Replace resume" : "Upload PDF resume"}
                        <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={uploadResume}
                            disabled={uploadingResume}
                            className="sr-only"
                        />
                    </label>
                    <p className="text-xs text-gray-400">PDF only, maximum 5 MB.</p>
                </section>
            </div>
        </main>
    );
}
