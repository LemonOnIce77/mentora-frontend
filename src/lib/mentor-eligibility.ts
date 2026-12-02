import type { Prisma } from '@prisma/client';

export const adminApproval = {
  status: 'APPROVED', reviewed_by: { not: null }, reviewed_at: { not: null },
} satisfies Prisma.mentor_applicationsWhereInput;

export const verifiedMentor = {
  status_mentor: 'APPROVED',
  role: { in: ['Mentor', 'MENTOR'] },
} satisfies Prisma.usersWhereInput;

export const approvalCount = {
  select: { mentor_applications_mentor_applications_user_idTousers: { where: adminApproval } },
} as const;

export function mentorIdentity(user: {
  role: string;
  status_mentor: string;
  _count?: { mentor_applications_mentor_applications_user_idTousers: number };
}) {
  if ((user.role || '').toLowerCase() === 'admin') {
    return { role: 'Admin', statusMentor: user.status_mentor || 'NONE' };
  }
  const approved =
    user.status_mentor === 'APPROVED' ||
    (user.role || '').toLowerCase() === 'mentor';
  return {
    role: approved ? 'Mentor' : 'Mentee',
    statusMentor: approved ? 'APPROVED' : (user.status_mentor || 'NONE'),
  };
}

// Fields required by the onboarding form.
export const mentorProfileFields = {
  onboarding_completed: true, nama_lengkap: true, nama_panggilan: true,
  universitas: true, prodi: true, semester: true, domisili: true, tgl_lahir: true,
} as const;

type ApplicantProfile = { onboarding_completed: boolean } &
  Record<Exclude<keyof typeof mentorProfileFields, 'onboarding_completed'>, string | null>;

export function hasMentorProfile(p: ApplicantProfile) {
  return Boolean(p.nama_lengkap?.trim()) && (p.onboarding_completed || Boolean(p.universitas?.trim()));
}

export function hasProfileDetails(p: Omit<ApplicantProfile, 'onboarding_completed'>) {
  return [p.nama_lengkap, p.universitas, p.prodi, p.domisili].every(value => !!value?.trim());
}
