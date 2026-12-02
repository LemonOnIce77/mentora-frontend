export function accountHome(user: {
  role: string;
  onboardingCompleted: boolean;
  statusMentor?: string;
}) {
  const role = (user.role || '').toLowerCase();
  if (role === 'admin') return '/admin';
  if (!user.onboardingCompleted) return '/onboarding';
  const isVerifiedMentor = role === 'mentor' || user.statusMentor === 'APPROVED';
  return isVerifiedMentor ? '/matching' : '/dashboard';
}
