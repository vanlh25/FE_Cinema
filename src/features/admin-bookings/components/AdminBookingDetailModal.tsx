import { AlertCircle, Ban } from 'lucide-react';
import { useState } from 'react';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { discountedAudience } from '../../account/services/ticketHistoryApi';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Modal } from '../../../shared/components/Modal';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { ResendTicketsButton } from '../../booking/components/ResendTicketsButton';
import { resendTickets } from '../../booking/services/bookingApi';
import { RefundList } from '../../booking/components/RefundList';
import { REFUND_METHOD_LABELS } from '../../booking/services/refund';
import { ScheduleChoicePanel } from '../../booking/components/ScheduleChoicePanel';
import {
  BOOKING_SOURCE_LABELS,
  BOOKING_STATUS_META,
  TICKET_STATUS_META,
  type AdminBookingRecord,
} from '../types/adminBookings.types';

// Props cho modal chi tiết đơn đặt vé và thao tác hủy đơn PENDING.
interface AdminBookingDetailModalProps {
  isOpen: boolean;
  booking?: AdminBookingRecord;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  isCancelling: boolean;
  cancelErrorMessage: string | null;
  onRetry: () => void;
  onClose: () => void;
  onCancelPendingBooking: (bookingId: number) => void;
}

/**
 * Hộp thoại xem chi tiết đơn đặt vé (mã đơn, suất chiếu, ghế, bắp nước, thanh toán, vé).
 * Chỉ cho phép hủy đơn khi đang ở trạng thái PENDING đúng hợp đồng BE; không thêm hoàn tiền giả.
 */
export function AdminBookingDetailModal({
  isOpen,
  booking,
  isLoading,
  isError,
  errorMessage,
  isCancelling,
  cancelErrorMessage,
  onRetry,
  onClose,
  onCancelPendingBooking,
}: AdminBookingDetailModalProps) {
  // Bước xác nhận 2 lần khi hủy đơn đang chờ thanh toán.
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  const handleClose = () => {
    setIsConfirmingCancel(false);
    onClose();
  };

  // Ghép danh sách mã ghế từ vé hoặc seatHolds.
  const seatLabels = booking
    ? (booking.tickets && booking.tickets.length > 0
        ? booking.tickets.map((t) => (t.seat ? `${t.seat.row}${t.seat.number}` : `#${t.id}`))
        : (booking.seatHolds ?? []).map((h) =>
            h.seat ? `${h.seat.row}${h.seat.number}` : `#${h.seatId}`,
          ))
    : [];

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg">
      <Modal.Header
        title={booking ? `Chi tiết đơn ${booking.bookingCode}` : 'Chi tiết đơn đặt vé'}
        description="Thông tin đối soát đơn hàng, suất chiếu, thanh toán và danh sách vé phát hành."
      />

      <Modal.Body className="space-y-4 text-sm">
        {isLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-16 w-full rounded-lg" />
            <SkeletonBlock className="h-24 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <ErrorState
            title="Không tìm thấy hoặc không thể tải đơn đặt vé"
            message={errorMessage ?? 'Đơn đặt vé không tồn tại hoặc bạn không có quyền xem.'}
            onRetry={onRetry}
          />
        ) : booking ? (
          <>
            {cancelErrorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{cancelErrorMessage}</span>
              </div>
            )}

            {/* Tóm tắt trạng thái, kênh bán và tổng tiền */}
            <div className="grid gap-3 rounded-lg border border-app-border bg-app-subtle/60 p-3.5 sm:grid-cols-3">
              <div>
                <p className="text-xs text-app-muted">Trạng thái đơn</p>
                <div className="mt-1">
                  <Badge variant={BOOKING_STATUS_META[booking.status].variant}>
                    {BOOKING_STATUS_META[booking.status].label}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-xs text-app-muted">Kênh &amp; Thanh toán</p>
                <p className="mt-1 font-medium text-app-text">
                  {BOOKING_SOURCE_LABELS[booking.source]}
                  {booking.payment?.method ? ` · ${REFUND_METHOD_LABELS[booking.payment.method]}` : ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-app-muted">Tổng thanh toán</p>
                <p className="mt-1 font-mono text-base font-bold text-brand font-tabular">
                  {formatCurrencyVnd(booking.totalAmount)}
                </p>
              </div>
            </div>

            {/* Thông tin suất chiếu, khách hàng và lịch sử mốc thời gian */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-app-border p-3">
                <p className="text-xs font-semibold text-app-muted">Suất chiếu &amp; Ghế</p>
                <p className="mt-1 font-semibold text-app-text">
                  {booking.showtime?.movie?.title ?? `Suất #${booking.showtimeId}`}
                </p>
                <p className="text-xs text-app-secondary">
                  {booking.showtime?.room?.cinema?.name ?? 'Chưa rõ rạp'} —{' '}
                  {booking.showtime?.room?.name ?? 'Chưa rõ phòng'}
                </p>
                <p className="mt-1 font-mono text-xs text-app-secondary font-tabular">
                  Giờ chiếu:{' '}
                  {booking.showtime?.publicStartTime
                    ? formatVietnamDateTime(booking.showtime.publicStartTime)
                    : '—'}
                </p>
                <p className="mt-1 text-xs text-app-secondary">
                  Ghế:{' '}
                  <strong className="font-mono text-app-text">
                    {booking.seatLabels ?? (seatLabels.length > 0 ? seatLabels.join(', ') : '—')}
                  </strong>
                </p>
              </div>

              <div className="rounded-lg border border-app-border p-3">
                <p className="text-xs font-semibold text-app-muted">Khách hàng &amp; Mốc thời gian</p>
                <p className="mt-1 font-semibold text-app-text">
                  {booking.user?.fullName ?? booking.guestName ?? 'Khách vãng lai'}
                </p>
                <p className="text-xs text-app-secondary">
                  {booking.user?.email ?? booking.guestEmail ?? 'Không gắn tài khoản thành viên'}
                </p>
                <p className="mt-1 font-mono text-xs text-app-muted font-tabular">
                  Tạo đơn: {formatVietnamDateTime(booking.createdAt)}
                </p>
                {booking.payment?.paymentDate && (
                  <p className="font-mono text-xs text-app-muted font-tabular">
                    Thanh toán: {formatVietnamDateTime(booking.payment.paymentDate)}
                  </p>
                )}
                {booking.discountAmount > 0 && (
                  <p className="mt-1 text-xs text-app-secondary">
                    Giảm giá:{' '}
                    <strong className="font-mono text-app-text font-tabular">
                      -{formatCurrencyVnd(booking.discountAmount)}
                    </strong>
                    {booking.promotion ? ` (${booking.promotion.code})` : ''}
                  </p>
                )}
              </div>
            </div>

            {/* Khoản trả thừa, trả muộn hoặc lệch tiền kèm lý do để quản lý xử lý */}
            <RefundList refunds={booking.refunds} />

            {/* Quản lý chọn thay khách, ví dụ khách mua tại quầy gọi điện tới */}
            <ScheduleChoicePanel bookingId={booking.id} change={booking.scheduleChange} isPaid={booking.status === 'PAID'} />

            {/* Danh sách bắp nước đi kèm (nếu có) */}
            {booking.bookingConcessions && booking.bookingConcessions.length > 0 && (
              <div className="rounded-lg border border-app-border p-3">
                <p className="mb-2 text-xs font-semibold text-app-muted">Bắp nước &amp; Combo</p>
                <ul className="space-y-1 text-xs">
                  {booking.bookingConcessions.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2">
                      <span className="text-app-text">
                        {item.product?.name ?? `Món #${item.id}`} × {item.quantity}
                      </span>
                      <span className="font-mono font-semibold text-app-text font-tabular">
                        {formatCurrencyVnd(item.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>
                {booking.status === 'PAID' && (
                  <p className="mt-2 text-xs text-app-secondary">
                    {booking.concessionsDeliveredAt ? `Đã giao lúc ${formatVietnamDateTime(booking.concessionsDeliveredAt)}` : 'Chưa giao cho khách'}
                  </p>
                )}
              </div>
            )}

            {/* Danh sách vé điện tử đã phát hành */}
            {booking.tickets && booking.tickets.length > 0 && (
              <div className="rounded-lg border border-app-border p-3">
                <p className="mb-2 text-xs font-semibold text-app-muted">
                  Vé đã phát hành ({booking.tickets.length})
                </p>
                <div className="space-y-1.5">
                  {booking.tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-app-subtle/60 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-mono font-semibold text-app-text">
                        {ticket.qrCode}
                        {ticket.seat ? ` · Ghế ${ticket.seat.row}${ticket.seat.number}` : ''}
                        {discountedAudience(ticket) && ` · ${discountedAudience(ticket)}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-app-secondary font-tabular">
                          {formatCurrencyVnd(ticket.price)}
                        </span>
                        <Badge variant={TICKET_STATUS_META[ticket.status].variant}>
                          {TICKET_STATUS_META[ticket.status].label}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
                {/* Đơn vãng lai không có email nên không có nút gửi lại. */}
                {booking.status === 'PAID' && (booking.user || booking.guestEmail) && booking.tickets.some((ticket) => ticket.status === 'ACTIVE') && (
                  <div className="mt-3"><ResendTicketsButton onSend={() => resendTickets(booking.id)} /></div>
                )}
              </div>
            )}

            {/* Khung xác nhận hủy đơn PENDING (chỉ hiện khi đúng trạng thái BE cho phép) */}
            {booking.status === 'PENDING' && isConfirmingCancel && (
              <div className="rounded-lg border border-surface-warning-text/30 bg-surface-warning-bg p-3 text-xs text-surface-warning-text">
                <p className="font-semibold">
                  Xác nhận hủy đơn chờ thanh toán {booking.bookingCode}?
                </p>
                <p className="mt-1">
                  Hệ thống sẽ giải phóng ghế đang giữ, hoàn tồn kho bắp nước và hoàn điểm tích lũy
                  (nếu có).
                </p>
              </div>
            )}
          </>
        ) : null}
      </Modal.Body>

      <Modal.Footer>
        <Button type="button" variant="secondary" disabled={isCancelling} onClick={handleClose}>
          Đóng
        </Button>

        {booking && booking.status === 'PENDING' && !isConfirmingCancel && (
          <Button
            type="button"
            variant="danger"
            leftIcon={<Ban className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => setIsConfirmingCancel(true)}
          >
            Hủy đơn chờ thanh toán
          </Button>
        )}

        {booking && booking.status === 'PENDING' && isConfirmingCancel && (
          <Button
            type="button"
            variant="danger"
            isLoading={isCancelling}
            onClick={() => onCancelPendingBooking(booking.id)}
          >
            Xác nhận hủy đơn
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
