import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { resendTickets } from '../../booking/services/bookingApi';
import { fetchOwnGuestOrder } from '../services/guestOrdersApi';
import { GuestOrderView } from './GuestOrderView';

/** Hiện mã QR ngay sau khi khách không tài khoản trả tiền xong. */
export function GuestPaidTickets({ bookingCode }: { bookingCode: string }) {
  const order = useQuery({
    queryKey: ['guest-order', bookingCode],
    queryFn: ({ signal }) => fetchOwnGuestOrder(bookingCode, signal),
    staleTime: 0,
  });
  if (order.isPending) return <PageLoader label="Đang mở vé…" />;
  if (order.isError) return <ErrorState title="Chưa mở được vé" message={order.error.message} onRetry={() => void order.refetch()} />;
  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-xl border border-app-border bg-app-surface p-5 text-sm">
        <p>Vé cũng được gửi tới email bạn đã nhập. Hãy lưu mã đơn <strong className="break-all font-mono">{bookingCode}</strong> để mở lại vé ở trang <Link to="/ticket-lookup" className="font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Tra cứu vé</Link>.</p>
        <p className="text-app-secondary">
          <Link to="/register" className="font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Tạo tài khoản</Link> bằng cùng email thì vé này tự có trong tài khoản của bạn.
        </p>
      </div>
      {/* Trình duyệt vừa mua đã có phiên của đơn nên không phải nhập lại email. */}
      <GuestOrderView order={order.data} onResend={() => resendTickets(order.data.bookingId)} />
    </div>
  );
}
