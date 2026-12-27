import { Clock3 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { checkoutHref } from '../../payment/services/paymentRoutes';
import type { PendingOrderState } from '../hooks/usePendingOrder';
import { CancelPendingBookingModal } from './CancelPendingBookingModal';

/** Nhắc khách còn đơn chưa trả tiền, kèm lối thanh toán tiếp hoặc hủy. */
export function PendingOrderNotice({ state }: { state: PendingOrderState }) {
  // Hộp xác nhận hủy chỉ mở khi khách bấm nút hủy
  const [isConfirming, setIsConfirming] = useState(false);
  // Lấy đơn đang chờ và thao tác hủy từ hook
  const { order, cancel } = state;
  // Không có đơn chờ thì không chiếm chỗ trên trang
  if (!order) return null;
  return (
    <section
      aria-label="Đơn đang chờ thanh toán"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-surface-warning-text/30 bg-surface-warning-bg p-4 text-surface-warning-text"
    >
      <div className="flex min-w-0 items-start gap-3">
        <Clock3 className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <div className="min-w-0 text-sm">
          {/* Mã đơn dài phải tự xuống dòng trên màn hình hẹp */}
          <p className="break-words font-semibold">
            Bạn còn đơn <span className="break-all font-mono">{order.bookingCode}</span> chưa thanh toán
          </p>
          <p className="mt-1">
            Đơn được giữ đến {formatVietnamDateTime(order.expiredAt)}. Hãy thanh toán hoặc hủy đơn này trước khi đặt đơn mới.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/* Mở lại bước chọn cách thanh toán của đơn cũ */}
        <Link
          to={checkoutHref(order.id)}
          className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-brand"
        >
          Thanh toán đơn này
        </Link>
        <Button
          variant="outline"
          onClick={() => {
            // Xóa lỗi của lần hủy trước rồi mới mở hộp xác nhận
            cancel.reset();
            setIsConfirming(true);
          }}
        >
          Hủy đơn
        </Button>
      </div>
      <CancelPendingBookingModal
        isOpen={isConfirming}
        bookingCode={order.bookingCode}
        isSubmitting={cancel.isPending}
        error={cancel.error}
        onClose={() => {
          // Không cho đóng khi yêu cầu hủy đang chạy
          if (!cancel.isPending) setIsConfirming(false);
        }}
        // Hủy xong thì đóng hộp, thông báo tự ẩn vì không còn đơn chờ
        onConfirm={() => cancel.mutate(order.id, { onSuccess: () => setIsConfirming(false) })}
      />
    </section>
  );
}
