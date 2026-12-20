import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../core/auth/useAuth';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { ProfileForm } from '../components/ProfileForm';
import { loadLoyaltyProfile, loadProfile, profileKey } from '../services/profileApi';

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });

/** Hồ sơ và điểm được tải độc lập để lỗi chính sách điểm không chặn chỉnh sửa. */
function ProfileContent({ userId }: { userId: number }) {
  const profile = useQuery({ queryKey: profileKey(userId), queryFn: ({ signal }) => loadProfile(signal) });
  const loyalty = useQuery({ queryKey: ['customer-loyalty-profile', userId], queryFn: ({ signal }) => loadLoyaltyProfile(signal) });
  const points = loyalty.data?.loyaltyPoints;

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Hồ sơ cá nhân</h1>
      {profile.isPending ? <PageLoader label="Đang tải hồ sơ…" /> : profile.isError ? (
        <ErrorState title="Không thể tải hồ sơ" message={profile.error.message} onRetry={() => void profile.refetch()} />
      ) : <ProfileForm key={userId} profile={profile.data} />}
      <section aria-labelledby="loyalty-heading" className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6">
        <h2 id="loyalty-heading" className="text-lg font-semibold">Điểm tích lũy</h2>
        {loyalty.isPending ? <p role="status" className="text-sm text-app-secondary">Đang tải điểm…</p> : loyalty.isError ? (
          <ErrorState title="Không thể tải điểm" message={loyalty.error.message} onRetry={() => void loyalty.refetch()} />
        ) : (
          <>
            {/* Không tự suy ra hạng, và không biến dữ liệu thiếu thành số dư 0. */}
            <p className="text-xl font-semibold">{points == null ? 'Chưa có dữ liệu điểm' : points.toLocaleString('vi-VN') + ' điểm'}</p>
            <dl className="grid gap-3 border-t border-app-border pt-3 text-sm sm:grid-cols-3">
              <div><dt className="text-app-secondary">Giá trị 1 điểm</dt><dd>{formatCurrencyVnd(loyalty.data.pointValue)}</dd></div>
              <div><dt className="text-app-secondary">Tỷ lệ tích điểm</dt><dd>{percent.format(loyalty.data.earnRate)}</dd></div>
              <div><dt className="text-app-secondary">Giảm tối đa bằng điểm</dt><dd>{percent.format(loyalty.data.maxDiscountRate)}</dd></div>
            </dl>
          </>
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
