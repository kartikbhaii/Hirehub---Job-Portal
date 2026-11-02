
import mongoose, { Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },

    role: {
      type: String,
      enum: ["student", "recruiter"],
      required: true,
    },

    phone: { type: String, default: "" },
    location: { type: String, default: "" },
    bio: { type: String, default: "" },

    education: {
      degree: { type: String, default: "" },
      college: { type: String, default: "" },
      graduationYear: { type: String, default: "" },
    },

    experience: [
      {
        company: { type: String, default: "" },
        position: { type: String, default: "" },
        duration: { type: String, default: "" },
        description: { type: String, default: "" },
      },
    ],

    skills: [{ type: String }],

    resumeUrl: { type: String, default: "" },
    resumePublicId: { type: String, default: "" },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
