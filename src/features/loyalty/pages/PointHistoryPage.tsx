import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../core/auth/useAuth';
import { cn, formatVietnamDateTime } from '../../../core/utils/formatters';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { AccountPagination } from '../../account/components/AccountPagination';
import { useAccountPageNumber } from '../../account/hooks/useAccountPageNumber';
import { loadPointHistory, POINT_CHANGE_LABELS } from '../services/loyaltyApi';

/** Từng lần cộng, trừ điểm và số dư sau mỗi lần. */
function PointHistory({ userId }: { userId: number }) {
  const page = useAccountPageNumber();
  const history = useQuery({
    queryKey: ['customer-point-history', userId, page],
    queryFn: ({ signal }) => loadPointHistory(page, signal),
  });
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Lịch sử điểm</h1>
      {history.isPending ? <PageLoader label="Đang tải lịch sử điểm…" /> : history.isError ? (
        <ErrorState title="Không thể tải lịch sử điểm" message={history.error.message} onRetry={() => void history.refetch()} />
      ) : (
        <>
          {history.data.items.length === 0 ? (
            <EmptyState title="Chưa có thay đổi nào về điểm" description="Điểm được cộng sau khi bạn thanh toán vé." />
          ) : (
            <ul className="divide-y divide-app-border rounded-xl border border-app-border bg-app-surface">
              {history.data.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{POINT_CHANGE_LABELS[item.type]}</p>
                    <p className="mt-0.5 break-words text-xs text-app-secondary">
                      {formatVietnamDateTime(item.createdAt)}{item.bookingCode && ' · Đơn ' + item.bookingCode}
                    </p>
                  </div>
                  <div className="text-right">
                    {/* Dấu cộng ghi rõ để không chỉ phân biệt bằng màu. */}
                    <p className={cn('font-mono text-sm font-semibold font-tabular', item.amount > 0 ? 'text-surface-success-text' : 'text-app-text')}>
                      {(item.amount > 0 ? '+' : '') + item.amount.toLocaleString('vi-VN')}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-app-muted font-tabular">Còn {item.balanceAfter.toLocaleString('vi-VN')}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <AccountPagination pagination={history.data.pagination} />
        </>
      )}
    </div>
  );
}

export default function PointHistoryPage() {
  const { user } = useAuth();
  return user ? <PointHistory userId={user.id} /> : null;
}
