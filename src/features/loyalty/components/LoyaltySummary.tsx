import { Link } from 'react-router-dom';
import { cn, formatCurrencyVnd } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { TIER_LABELS, type LoyaltyProfile } from '../services/loyaltyApi';

// Tỷ lệ tích điểm, ví dụ 12%.
const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });

/** Điểm, hạng hiện tại, phần còn thiếu để lên hạng và quyền lợi từng hạng. */
export function LoyaltySummary({ loyalty }: { loyalty: LoyaltyProfile }) {
  const { loyaltyPoints: points, nextTier, yearlySpend } = loyalty;
  // Phần trăm chặng đường tới hạng kế tiếp, không vượt 100.
  const progress = nextTier ? Math.min(100, Math.floor((yearlySpend / nextTier.minSpend) * 100)) : 100;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Dữ liệu thiếu thì nói rõ, không hiện thành 0 điểm. */}
        <p className="text-xl font-semibold">{points == null ? 'Chưa có dữ liệu điểm' : points.toLocaleString('vi-VN') + ' điểm'}</p>
        <Badge variant={loyalty.tier === 'GOLD' ? 'vip' : 'neutral'} size="md">Hạng {TIER_LABELS[loyalty.tier]}</Badge>
      </div>
      <div className="space-y-2">
        <div role="progressbar" aria-label="Tiến độ lên hạng" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-app-subtle">
          <div className="h-full rounded-full bg-brand" style={{ width: progress + '%' }} />
        </div>
        <p className="text-sm text-app-secondary">
          {nextTier
            ? `Còn ${formatCurrencyVnd(nextTier.minSpend - yearlySpend)} nữa để lên hạng ${TIER_LABELS[nextTier.tier]}.`
            : 'Bạn đang ở hạng cao nhất.'}
          {' '}Đã chi {formatCurrencyVnd(yearlySpend)} trong 12 tháng qua.
        </p>
      </div>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Điều kiện và mức tích điểm của từng hạng</caption>
        <thead>
          <tr className="border-b border-app-border text-xs text-app-secondary">
            <th scope="col" className="py-2 pr-3 font-semibold">Hạng</th>
            <th scope="col" className="py-2 pr-3 font-semibold">Chi trong 12 tháng</th>
            <th scope="col" className="py-2 text-right font-semibold">Tích điểm</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-app-border">
          {loyalty.tiers.map((rule) => (
            // Hạng của khách in đậm để dễ đối chiếu.
            <tr key={rule.tier} className={cn(rule.tier === loyalty.tier && 'font-semibold')}>
              <td className="py-2 pr-3">{TIER_LABELS[rule.tier]}</td>
              <td className="py-2 pr-3">{rule.minSpend === 0 ? 'Mọi khách có tài khoản' : 'Từ ' + formatCurrencyVnd(rule.minSpend)}</td>
              <td className="py-2 text-right font-mono font-tabular">{percent.format(rule.earnRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-app-secondary">
        Mỗi điểm trị giá {formatCurrencyVnd(loyalty.pointValue)}, trả được tối đa {percent.format(loyalty.maxDiscountRate)} một đơn.
      </p>
      <Link to="/account/points" className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Xem lịch sử điểm</Link>
    </div>
  );
}
