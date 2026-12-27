import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { AccountPagination } from '../../account/components/AccountPagination';
import { useAccountPageNumber } from '../../account/hooks/useAccountPageNumber';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import { loadNotifications, markNotificationsRead, notificationDestination, notificationsKey } from '../services/notificationsApi';

/** Đọc từng mục hoặc tất cả; chỉ cập nhật số đếm từ API thành công. */
function NotificationList({ userId }: { userId: number }) {
  const client = useQueryClient();
  const page = useAccountPageNumber();
  const unread = useUnreadNotifications(userId);
  const list = useQuery({
    queryKey: [...notificationsKey(userId), 'page', page],
    queryFn: ({ signal }) => loadNotifications(page, signal),
    refetchOnWindowFocus: 'always',
  });
  const mark = useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: async () => {
      const queryKey = notificationsKey(userId);
      // Không để snapshot bắt đầu trước PATCH ghi đè trạng thái vừa lưu.
      await client.cancelQueries({ queryKey });
      await client.invalidateQueries({ queryKey });
    },
  });
  const count = unread.data?.count;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Thông báo</h1>
          <p role="status" className="mt-2 text-sm text-app-secondary">
            {count === undefined ? (unread.isPending ? 'Đang tải số chưa đọc…' : 'Chưa tải được số chưa đọc') : count + ' thông báo chưa đọc'}
          </p>
          {unread.isError && <Button variant="ghost" size="sm" onClick={() => void unread.refetch()}>Tải lại số chưa đọc</Button>}
        </div>
        <Button variant="outline" disabled={mark.isPending || !(count || list.data?.items.some((item) => !item.isRead))} onClick={() => mark.mutate(null)}>Đánh dấu đọc tất cả</Button>
      </header>
      {mark.isError && <p role="alert" className="rounded-lg bg-surface-danger-bg p-3 text-sm text-surface-danger-text">{mark.error.message}</p>}
      {list.isPending ? <PageLoader label="Đang tải thông báo…" /> : list.isError ? (
        <ErrorState title="Không thể tải thông báo" message={list.error.message} onRetry={() => void list.refetch()} />
      ) : (
        <>
          {list.data.items.length === 0 ? <EmptyState title={list.data.pagination.totalItems ? 'Không có thông báo trên trang này' : 'Chưa có thông báo'} /> : (
            <ul className="divide-y divide-app-border rounded-xl border border-app-border bg-app-surface">
              {list.data.items.map((item) => {
                const destination = notificationDestination(item.link);
                return (
                  <li key={item.id} className="space-y-2 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="min-w-0 break-words text-sm font-semibold">{item.subject}</h2>
                      {!item.isRead && <Badge variant="info">Chưa đọc</Badge>}
                    </div>
                    <p className="whitespace-pre-line break-words text-sm text-app-secondary">{item.content}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <time dateTime={item.createdAt} className="mr-auto text-xs text-app-muted">{formatVietnamDateTime(item.createdAt)}</time>
                      {!item.isRead && <Button variant="ghost" size="sm" disabled={mark.isPending} aria-label={'Đánh dấu đã đọc: ' + item.subject} onClick={() => mark.mutate(item.id)}>Đánh dấu đã đọc</Button>}
                      {destination && <Link to={destination} className="inline-flex min-h-9 items-center rounded-sm text-sm font-semibold text-brand-text-light focus-visible:outline-brand">{destination === '/promotions' ? 'Xem ưu đãi' : 'Xem chi tiết'}</Link>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <AccountPagination pagination={list.data.pagination} />
        </>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  const { user } = useAuth();
  return user ? <NotificationList key={user.id} userId={user.id} /> : null;
}
