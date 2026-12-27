import { formatCurrencyVnd } from '../../../core/utils/formatters';
import type { ShiftSummary } from '../services/shiftsApi';

/** Các khoản tiền của một ca, dùng ở thẻ ca hiện tại và hộp chốt ca. */
export function ShiftTotals({ shift }: { shift: ShiftSummary }) {
  // Dòng cuối là số tiền phải có trong ngăn kéo nên tách riêng bên dưới.
  const lines = [
    { label: 'Tiền đầu ca', amount: shift.openingCash },
    { label: 'Thu tiền mặt', amount: shift.cashTotal },
    { label: 'Thu chuyển khoản', amount: shift.transferTotal },
    { label: 'Thu quẹt thẻ', amount: shift.cardTotal },
  ];
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-3">
        <dt className="text-app-secondary">Số đơn đã thu</dt>
        <dd className="font-mono font-tabular">{shift.orderCount}</dd>
      </div>
      {lines.map((line) => (
        <div key={line.label} className="flex justify-between gap-3">
          <dt className="text-app-secondary">{line.label}</dt>
          <dd className="font-mono font-tabular">{formatCurrencyVnd(line.amount)}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 border-t border-app-border pt-2 font-semibold">
        <dt>Tiền mặt phải có</dt>
        <dd className="font-mono font-tabular">{formatCurrencyVnd(shift.expectedCash)}</dd>
      </div>
    </dl>
  );
}
