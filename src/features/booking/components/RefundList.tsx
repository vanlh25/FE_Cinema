import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { REFUND_METHOD_LABELS, REFUND_REASON_LABELS, REFUND_STATUS_META, type BookingRefund } from '../services/refund';

/** Tình trạng các khoản hoàn tiền của một đơn, dùng cho cả khách hàng và quản trị. */
export function RefundList({ refunds }: { refunds: BookingRefund[] | undefined }) {
  // Phần lớn đơn không có khoản nào cần hoàn
  if (!refunds?.length) return null;
  return (
    <section aria-label="Hoàn tiền" className="rounded-lg border border-app-border bg-app-subtle p-3 text-sm">
      <h2 className="font-semibold text-app-text">Hoàn tiền</h2>
      <ul className="mt-2 divide-y divide-app-border">
        {refunds.map((refund) => {
          // Nhãn và màu theo trạng thái chờ hoàn hoặc đã hoàn
          const status = REFUND_STATUS_META[refund.status];
          return (
            <li key={refund.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="text-app-text">{REFUND_REASON_LABELS[refund.reason]} · {REFUND_METHOD_LABELS[refund.method]}</p>
                {/* Mã giao dịch giúp khách đối chiếu với ngân hàng hoặc ví */}
                {refund.refundedAt && (
                  <p className="mt-0.5 break-words text-xs text-app-secondary">
                    Đã chuyển {formatVietnamDateTime(refund.refundedAt)} · Mã giao dịch <span className="break-all font-mono">{refund.refundCode}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <strong className="font-tabular text-app-text">{formatCurrencyVnd(refund.amount)}</strong>
                <Badge variant={status.variant}>{status.label}</Badge>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
