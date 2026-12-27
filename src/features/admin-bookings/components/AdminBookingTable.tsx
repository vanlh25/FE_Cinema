import { ChevronLeft, ChevronRight, Eye, ReceiptText } from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import {
  BOOKING_SOURCE_LABELS,
  BOOKING_STATUS_META,
  type AdminBookingRecord,
} from '../types/adminBookings.types';

// Props cho bảng danh sách đơn đặt vé quản trị.
interface AdminBookingTableProps {
  bookings: AdminBookingRecord[];
  pagination?: IPaginationMeta;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onSelectBooking: (bookingId: number) => void;
}

/** Bảng danh sách đơn đặt vé theo phân trang server từ GET /bookings. */
export function AdminBookingTable({
  bookings,
  pagination,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onPageChange,
  onSelectBooking,
}: AdminBookingTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonBlock key={index} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách đơn đặt vé"
        message={errorMessage ?? 'Đã xảy ra lỗi khi đọc danh sách đơn đặt vé.'}
        onRetry={onRetry}
      />
    );
  }

  if (bookings.length === 0) {
    return (
      <EmptyState
        icon={<ReceiptText className="h-7 w-7" strokeWidth={1.75} />}
        title="Không có đơn đặt vé phù hợp"
        description="Thử đổi từ khóa hoặc bỏ bớt điều kiện lọc."
      />
    );
  }

  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalItems = pagination?.totalItems ?? bookings.length;

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Mã đơn / Kênh</th>
              <th className="px-4 py-3">Khách hàng</th>
              <th className="px-4 py-3">Phim &amp; Suất chiếu</th>
              <th className="px-4 py-3">Tổng tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {bookings.map((booking) => {
              const statusMeta = BOOKING_STATUS_META[booking.status];
              const movieTitle =
                booking.showtime?.movie?.title ?? `Suất #${booking.showtimeId}`;
              const cinemaName = booking.showtime?.room?.cinema?.name;
              const roomName = booking.showtime?.room?.name;

              return (
                <tr
                  key={booking.id}
                  className="transition-colors duration-150 hover:bg-app-subtle/50"
                >
                  <td className="px-4 py-3">
                    <p className="font-mono text-sm font-bold text-app-text">
                      {booking.bookingCode}
                    </p>
                    <p className="mt-0.5 text-xs text-app-muted">
                      ID #{booking.id} · {BOOKING_SOURCE_LABELS[booking.source]}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-medium text-app-text">
                      {booking.user?.fullName ?? booking.guestName ?? 'Khách vãng lai'}
                    </p>
                    <p className="text-xs text-app-secondary">
                      {booking.user?.email ?? booking.guestEmail ??
                        (booking.staff ? `NV: ${booking.staff.fullName}` : 'Không gắn tài khoản')}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-medium text-app-text">{movieTitle}</p>
                    <p className="text-xs text-app-secondary">
                      {cinemaName ? `${cinemaName} · ` : ''}
                      {roomName ? `${roomName} · ` : ''}
                      <span className="font-mono font-tabular">
                        {booking.showtime?.publicStartTime
                          ? formatVietnamDateTime(booking.showtime.publicStartTime)
                          : '—'}
                      </span>
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-app-text font-tabular">
                      {formatCurrencyVnd(booking.totalAmount)}
                    </p>
                    <p className="font-mono text-[11px] text-app-muted font-tabular">
                      Tạo: {formatVietnamDateTime(booking.createdAt)}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Eye className="h-3.5 w-3.5" strokeWidth={1.75} />}
                      onClick={() => onSelectBooking(booking.id)}
                    >
                      Xem đơn
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Thanh phân trang server */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3 text-xs text-app-secondary">
        <p className="font-mono font-tabular">
          Tổng <strong className="text-app-text">{totalItems}</strong> đơn đặt vé · Trang{' '}
          <strong className="text-app-text">
            {currentPage}/{totalPages}
          </strong>
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Trước
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Sau
          </Button>
        </div>
      </div>
    </div>
  );
}
