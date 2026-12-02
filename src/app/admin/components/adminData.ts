export type TabKey =
  | "overview"
  | "accounts"
  | "verification"
  | "mentors"
  | "schedules"
  | "skills"
  | "certificates";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export type Submission = {
  id: string;
  realId?: number;
  name: string;
  email: string;
  initials: string;
  tone: string;
  university: string;
  program: string;
  semester: string;
  city: string;
  skills: string[];
  experience: string;
  documentName: string;
  documentUrl: string;
  status: SubmissionStatus;
  rejectionReason?: string;
  submittedAt: string;
};

export type Mentor = {
  id: string;
  numericId?: number;
  name: string;
  initials: string;
  tone: string;
  program: string;
  university: string;
  city: string;
  mode: "Online" | "Tatap Muka";
  skills: string[];
  eduPoints: number;
};

export type ToastItem = {
  id: string;
  tone: "success" | "danger";
  title: string;
  message: string;
};

export const initialSubmissions: Submission[] = [];

export const mentors: Mentor[] = [];

export function getInitials(name: string): string {
  const parts = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
