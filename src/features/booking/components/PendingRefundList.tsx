import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { describePendingRefund, type PendingRefund } from '../services/pendingRefund';

/** Danh sách khoản tiền đang chờ hoàn, dùng cho cả khách hàng và quản trị. */
export function PendingRefundList({ refunds }: { refunds: PendingRefund[] | undefined }) {
  // Phần lớn đơn không có khoản nào cần hoàn
  if (!refunds?.length) return null;
  return (
    <section aria-label="Khoản chờ hoàn tiền" className="rounded-lg border border-surface-warning-text/30 bg-surface-warning-bg p-3 text-sm text-surface-warning-text">
      <h2 className="font-semibold">Đang chờ hoàn tiền</h2>
      <ul className="mt-2 space-y-1">
        {refunds.map((refund) => {
          // Tách phần diễn giải khỏi JSX để dễ đọc
          const { amount, detail } = describePendingRefund(refund);
          return (
            <li key={refund.id} className="flex flex-wrap justify-between gap-2">
              <span>{detail}</span>
              <strong className="font-tabular">{formatCurrencyVnd(amount)}</strong>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
