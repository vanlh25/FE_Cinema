import { Undo2 } from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { REFUND_METHOD_LABELS, REFUND_REASON_LABELS, REFUND_STATUS_META } from '../../booking/services/refund';
import type { AdminRefund } from '../types/adminRefunds.types';

interface RefundTableProps {
  refunds: AdminRefund[];
  pagination: IPaginationMeta;
  onPageChange: (page: number) => void;
  onSelect: (refund: AdminRefund) => void;
}

/** Bảng các khoản hoàn, mỗi dòng đủ thông tin để quản lý chuyển tiền. */
export function RefundTable({ refunds, pagination, onPageChange, onSelect }: RefundTableProps) {
  // Không có khoản nào khớp bộ lọc
  if (refunds.length === 0) {
    return <EmptyState icon={<Undo2 className="h-7 w-7" strokeWidth={1.75} />} title="Không có khoản hoàn tiền nào" description="Khoản mới sẽ hiện ở đây khi rạp hủy suất, đổi giờ hoặc khách trả thừa tiền." />;
  }
  // Tổng số trang tối thiểu là 1 để không hiện "1/0"
  const totalPages = Math.max(1, pagination.totalPages);
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Đơn</th>
              <th className="px-4 py-3">Khách hàng</th>
              <th className="px-4 py-3">Lý do</th>
              <th className="px-4 py-3 text-right">Số tiền</th>
              <th className="px-4 py-3">Tình trạng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border align-top">
            {refunds.map((refund) => (
              <tr key={refund.id}>
                <td className="px-4 py-3">
                  <p className="whitespace-nowrap font-mono text-xs font-semibold">{refund.booking.bookingCode}</p>
                  <p className="mt-0.5 text-xs text-app-secondary">{refund.booking.showtime?.movie.title}</p>
                </td>
                <td className="px-4 py-3">
                  {/* Đơn bán tại quầy có thể không gắn tài khoản */}
                  <p>{refund.booking.user?.fullName ?? refund.booking.guestName ?? 'Khách mua tại quầy'}</p>
                  <p className="mt-0.5 break-all text-xs text-app-secondary">{refund.booking.user?.phone ?? refund.booking.user?.email ?? refund.booking.guestPhone}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{REFUND_REASON_LABELS[refund.reason]}</p>
                  <p className="mt-0.5 text-xs text-app-secondary">{formatVietnamDateTime(refund.createdAt)}</p>
                  {/* Nơi khách đã trả và mã giao dịch để tìm trên trang của cổng */}
                  <p className="mt-0.5 break-words text-xs text-app-secondary">{REFUND_METHOD_LABELS[refund.method]}{refund.paymentCode && <> · <span className="font-mono">{refund.paymentCode}</span></>}</p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-right font-semibold font-tabular">{formatCurrencyVnd(refund.amount)}</td>
                <td className="px-4 py-3">
                  <div><Badge variant={REFUND_STATUS_META[refund.status].variant}>{REFUND_STATUS_META[refund.status].label}</Badge></div>
                  {/* Khoản đã xong hiện người xử lý và mã giao dịch */}
                  {refund.refundedAt && (
                    <p className="mt-1 break-all text-xs text-app-secondary">
                      {formatVietnamDateTime(refund.refundedAt)} · {refund.processedBy?.fullName} · <span className="font-mono">{refund.refundCode}</span>
                    </p>
                  )}
                  {/* Thao tác chính nằm ngay cạnh tình trạng để không bị khuất trên màn hình hẹp */}
                  {refund.status === 'PENDING' && (
                    <Button size="sm" variant="outline" className="mt-2" aria-label={'Ghi nhận đã hoàn đơn ' + refund.booking.bookingCode} onClick={() => onSelect(refund)}>Đã hoàn</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3 text-xs text-app-secondary">
        <p>Tổng {pagination.totalItems} khoản · Trang {pagination.page}/{totalPages}</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)}>Trước</Button>
          <Button size="sm" variant="outline" disabled={pagination.page >= totalPages} onClick={() => onPageChange(pagination.page + 1)}>Sau</Button>
        </div>
      </div>
    </div>
  );
}
