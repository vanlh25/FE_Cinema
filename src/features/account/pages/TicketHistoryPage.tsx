import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { AccountPagination } from '../components/AccountPagination';
import { BookingHistoryCard, TicketCard } from '../components/TicketHistoryCards';
import { useAccountPageNumber } from '../hooks/useAccountPageNumber';
import { loadMyBookings, loadMyTickets } from '../services/ticketHistoryApi';

/** Danh sách vé phân trang từ tài khoản hiện tại, không dựng QR trong lưới. */
function TicketsList({ userId }: { userId: number }) {
  const page = useAccountPageNumber();
  const result = useQuery({
    queryKey: ['customer-tickets', userId, page],
    queryFn: ({ signal }) => loadMyTickets(page, signal),
  });
  if (result.isPending) return <PageLoader label="Đang tải vé…" />;
  if (result.isError) return <ErrorState title="Không thể tải vé" message={result.error.message} onRetry={() => void result.refetch()} />;
  const { items, pagination } = result.data;
  return (
    <div className="space-y-4">
      {items.length > 0 ? items.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} />) : (
        <EmptyState title={pagination.totalItems ? 'Không có vé trên trang này' : 'Bạn chưa có vé điện tử'} description="Vé xuất hiện sau khi đơn đặt vé được thanh toán." action={<Link to="/account/bookings" className="font-semibold text-brand-text-light">Xem lịch sử đặt vé</Link>} />
      )}
      <AccountPagination pagination={pagination} />
    </div>
  );
}

/** Lịch sử gồm cả đơn chưa xuất vé hoặc đã bị hủy. */
function BookingsList({ userId }: { userId: number }) {
  const page = useAccountPageNumber();
  const result = useQuery({
    queryKey: ['customer-bookings', userId, page],
    queryFn: ({ signal }) => loadMyBookings(page, signal),
  });
  if (result.isPending) return <PageLoader label="Đang tải lịch sử đặt vé…" />;
  if (result.isError) return <ErrorState title="Không thể tải lịch sử đặt vé" message={result.error.message} onRetry={() => void result.refetch()} />;
  const { items, pagination } = result.data;
  return (
    <div className="space-y-4">
      {items.length > 0 ? items.map((booking) => <BookingHistoryCard key={booking.id} booking={booking} />) : (
        <EmptyState title={pagination.totalItems ? 'Không có đơn trên trang này' : 'Bạn chưa có đơn đặt vé'} action={<Link to="/showtimes" className="font-semibold text-brand-text-light">Xem lịch chiếu</Link>} />
      )}
      <AccountPagination pagination={pagination} />
    </div>
  );
}

/** Hai danh sách dùng cùng bố cục nhưng mỗi danh sách giữ đúng hợp đồng của API. */
export default function TicketHistoryPage({ kind }: { kind: 'tickets' | 'bookings' }) {
  const { user } = useAuth();
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">{kind === 'tickets' ? 'Vé điện tử' : 'Lịch sử đặt vé'}</h1>
      {user && (kind === 'tickets' ? <TicketsList userId={user.id} /> : <BookingsList userId={user.id} />)}
    </div>
  );
}
