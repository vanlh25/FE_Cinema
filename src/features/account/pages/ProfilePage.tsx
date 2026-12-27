import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../core/auth/useAuth';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { ProfileForm } from '../components/ProfileForm';
import { LoyaltySummary } from '../../loyalty/components/LoyaltySummary';
import { loadLoyaltyProfile, loyaltyKey } from '../../loyalty/services/loyaltyApi';
import { loadProfile, profileKey } from '../services/profileApi';

/** Hồ sơ và điểm được tải độc lập để lỗi chính sách điểm không chặn chỉnh sửa. */
function ProfileContent({ userId }: { userId: number }) {
  const profile = useQuery({ queryKey: profileKey(userId), queryFn: ({ signal }) => loadProfile(signal) });
  const loyalty = useQuery({ queryKey: loyaltyKey(userId), queryFn: ({ signal }) => loadLoyaltyProfile(signal) });

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Hồ sơ cá nhân</h1>
      {profile.isPending ? <PageLoader label="Đang tải hồ sơ…" /> : profile.isError ? (
        <ErrorState title="Không thể tải hồ sơ" message={profile.error.message} onRetry={() => void profile.refetch()} />
      ) : <ProfileForm key={userId} profile={profile.data} />}
      <section aria-labelledby="loyalty-heading" className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6">
        <h2 id="loyalty-heading" className="text-lg font-semibold">Điểm và hạng thành viên</h2>
        {loyalty.isPending ? <p role="status" className="text-sm text-app-secondary">Đang tải điểm…</p> : loyalty.isError ? (
          <ErrorState title="Không thể tải điểm" message={loyalty.error.message} onRetry={() => void loyalty.refetch()} />
        ) : (
          <LoyaltySummary loyalty={loyalty.data} />
        )}
      </section>
    </div>
  );
}

/** Route bảo vệ bởi Auth guard của khu vực tài khoản. */
export default function ProfilePage() {
  const { user } = useAuth();
  return user ? <ProfileContent userId={user.id} /> : null;
}
