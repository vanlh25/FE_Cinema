import { CheckCircle2, Search, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { AdminBookingDetailModal } from '../components/AdminBookingDetailModal';
import { AdminBookingTable } from '../components/AdminBookingTable';
import { useAdminBookings } from '../hooks/useAdminBookings';

/**
 * Trang Tra cứu & quản lý đơn đặt vé (/admin/bookings — P6.10).
 * Hỗ trợ duyệt danh sách phân trang, tra cứu nhanh theo ID đơn và hủy đơn PENDING theo quyền BE.
 */
export default function AdminBookingsPage() {
  const {
    listQuery,
    detailQuery,
    selectedBookingId,
    isCorrectingPage,
    feedbackMessage,
    setFeedbackMessage,
    cancelMutation,
    setPage,
    openDetail,
    closeDetail,
  } = useAdminBookings();

  // Ô tra cứu nhanh đơn theo ID số nguyên dương (gọi trực tiếp GET /bookings/:id).
  const [lookupIdText, setLookupIdText] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);

  const handleLookupSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = lookupIdText.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) {
      setLookupError('Vui lòng nhập ID đơn đặt vé hợp lệ (số nguyên dương).');
      return;
    }
    setLookupError(null);
    openDetail(Number(trimmed));
  };

  const cancelErrorMessage =
    cancelMutation.error instanceof Error ? cancelMutation.error.message : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-app-text">
          Tra cứu &amp; quản lý đơn đặt vé
        </h1>
        <p className="mt-1 text-sm text-app-secondary">
          Theo dõi toàn bộ đơn đặt vé trực tuyến và tại quầy, kiểm tra vé phát hành và hủy đơn chờ
          thanh toán khi cần.
        </p>
      </div>

      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-surface-success-text/25 bg-surface-success-bg px-4 py-3 text-sm text-surface-success-text"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setFeedbackMessage(null)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-app-surface/60"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Thanh tra cứu nhanh chi tiết đơn theo ID */}
      <section
        aria-label="Tra cứu nhanh đơn đặt vé theo ID"
        className="rounded-xl border border-app-border bg-app-surface p-4"
      >
        <form onSubmit={handleLookupSubmit} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <Input
              label="Tra cứu nhanh theo ID đơn"
              placeholder="Nhập ID đơn (ví dụ: 1024)…"
              value={lookupIdText}
              error={lookupError ?? undefined}
              onChange={(event) => {
                setLookupIdText(event.currentTarget.value);
                setLookupError(null);
              }}
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
          >
            Mở chi tiết đơn
          </Button>
        </form>
      </section>

      <AdminBookingTable
        bookings={listQuery.data?.bookings ?? []}
        pagination={listQuery.data?.pagination}
        isLoading={listQuery.isPending || isCorrectingPage}
        isError={listQuery.isError}
        errorMessage={listQuery.error instanceof Error ? listQuery.error.message : undefined}
        onRetry={() => void listQuery.refetch()}
        onPageChange={setPage}
        onSelectBooking={openDetail}
      />

      <AdminBookingDetailModal
        isOpen={selectedBookingId !== null}
        booking={detailQuery.data}
        isLoading={detailQuery.isPending}
        isError={detailQuery.isError}
        errorMessage={detailQuery.error instanceof Error ? detailQuery.error.message : undefined}
        isCancelling={cancelMutation.isPending}
        cancelErrorMessage={cancelErrorMessage}
        onRetry={() => void detailQuery.refetch()}
        onClose={closeDetail}
        onCancelPendingBooking={(bookingId) => cancelMutation.mutate(bookingId)}
      />
    </div>
  );
}
