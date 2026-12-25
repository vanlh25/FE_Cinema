import { cn, formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import type { BookingQuote } from '../types/booking.types';

// Số tiền do máy chủ tính và trạng thái của lần tính gần nhất.
interface OrderTotalsProps {
  quote: BookingQuote | undefined;
  seatCount: number;
  // Số điểm khách nhập, để giải thích khi chỉ dùng hết một phần.
  requestedPoints: number;
  isCurrent: boolean;
  error: Error | null;
  onRetry: () => void;
}

/** Bảng tiền trước khi tạo đơn: từng khoản, phần được giảm và số phải trả. */
export function OrderTotals({ quote, seatCount, requestedPoints, isCurrent, error, onRetry }: OrderTotalsProps) {
  // Lỗi như mã đã dùng hoặc thiếu điểm phải hiện thay cho số tiền cũ.
  if (error) {
    return (
      <div className="space-y-2 border-t border-app-border pt-4">
        <p role="alert" className="text-sm text-surface-danger-text">{error.message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>Tính lại</Button>
      </div>
    );
  }
  if (!quote) return <p role="status" className="border-t border-app-border pt-4 text-sm text-app-secondary">Đang tính tiền…</p>;
  // Dòng giảm giá chỉ hiện khi thật sự có giảm.
  const lines = [
    { label: `Vé xem phim × ${seatCount}`, amount: quote.ticketTotal, isShown: true },
    { label: 'Bắp nước', amount: quote.concessionTotal, isShown: quote.concessionTotal > 0 },
    { label: 'Giảm từ mã ưu đãi', amount: -quote.promotionDiscount, isShown: quote.promotionDiscount > 0 },
    { label: `Giảm từ ${quote.pointsUsed.toLocaleString('vi-VN')} điểm`, amount: -quote.pointsDiscount, isShown: quote.pointsDiscount > 0 },
  ].filter((line) => line.isShown);
  return (
    <dl aria-busy={!isCurrent} className={cn('space-y-2 border-t border-app-border pt-4 text-sm transition-opacity duration-150', !isCurrent && 'opacity-60')}>
      {lines.map((line) => (
        <div key={line.label} className="flex justify-between gap-3">
          <dt className="text-app-secondary">{line.label}</dt>
          <dd className={cn('font-mono font-tabular', line.amount < 0 && 'text-surface-success-text')}>{formatCurrencyVnd(line.amount)}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-3 border-t border-app-border pt-3">
        <dt className="font-semibold">Tổng phải trả</dt>
        <dd className="font-mono text-xl font-bold font-tabular">{formatCurrencyVnd(quote.totalAmount)}</dd>
      </div>
      {/* Mã đã giảm gần hết hoặc chạm trần 20% thì phần điểm dư được giữ lại. */}
      {isCurrent && requestedPoints > quote.pointsUsed && (
        <div className="text-app-secondary">
          <dt className="sr-only">Ghi chú điểm</dt>
          <dd>Đơn này chỉ dùng được {quote.pointsUsed.toLocaleString('vi-VN')} điểm, số còn lại vẫn ở trong tài khoản của bạn.</dd>
        </div>
      )}
    </dl>
  );
}
