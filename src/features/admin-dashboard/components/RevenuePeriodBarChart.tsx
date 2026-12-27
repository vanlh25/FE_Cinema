import { useMemo, useState } from 'react';
import { cn, formatCurrencyVnd } from '../../../core/utils/formatters';
import {
  formatCompactVnd,
  formatRevenuePeriodLabel,
} from '../services/statisticsService';
import type {
  RevenueStatisticItem,
  RevenueTimeFrame,
} from '../types/dashboard.types';

// Props cho biểu đồ cột doanh thu theo kỳ.
interface RevenuePeriodBarChartProps {
  // Danh sách các kỳ đã lọc từ Backend.
  items: RevenueStatisticItem[];
  // Khung gom nhóm để định dạng nhãn từng kỳ.
  timeFrame: RevenueTimeFrame;
  // Giá trị doanh thu lớn nhất trong tập dữ liệu (có thể bằng 0).
  maxRevenue: number;
}

// Các mốc chia lưới ngang chuẩn (0%, 25%, 50%, 75%, 100%) giúp đọc độ cao cột nhanh.
const GRID_RATIOS = [1, 0.75, 0.5, 0.25, 0] as const;

/**
 * Biểu đồ cột tương tác hiển thị doanh thu theo kỳ, hỗ trợ focus bàn phím,
 * xử lý giá trị bằng 0 và cuộn ngang riêng khi có nhiều kỳ.
 *
 * @param props Danh sách kỳ, khung thời gian và giá trị lớn nhất để chuẩn hóa thang đo
 * @returns Khối biểu đồ cột chuẩn Clean Light Mode
 */
export function RevenuePeriodBarChart({
  items,
  timeFrame,
  maxRevenue,
}: RevenuePeriodBarChartProps) {
  // Lưu kỳ đang được rê chuột hoặc focus bàn phím để đọc đúng số tiền VND.
  const [activePeriodKey, setActivePeriodKey] = useState<string | null>(null);

  // Mặc định làm nổi bật kỳ mới nhất nếu người dùng chưa chọn cột cụ thể.
  const highlightedItem = useMemo(() => {
    if (items.length === 0) return null;
    if (activePeriodKey) {
      const matched = items.find((item) => item.period === activePeriodKey);
      if (matched) return matched;
    }
    return items[items.length - 1] ?? null;
  }, [items, activePeriodKey]);

  return (
    <div className="mt-5 space-y-3">
      {highlightedItem && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-app-border bg-app-bg px-3.5 py-2 text-xs">
          <span className="font-medium text-app-secondary">
            Đang xem:{' '}
            <strong className="text-app-text">
              {formatRevenuePeriodLabel(highlightedItem.period, timeFrame)}
            </strong>
          </span>
          <span className="font-mono text-sm font-bold tabular-nums text-brand-text-light">
            {formatCurrencyVnd(highlightedItem.revenue)}
          </span>
        </div>
      )}

      {/* Khung chứa trục Y cố định + vùng cột cuộn ngang gọn khi kỳ dữ liệu dài */}
      <div className="flex min-w-0 gap-2">
        <div
          aria-hidden="true"
          className="flex h-60 w-16 shrink-0 flex-col justify-between pb-8 pt-1 text-right font-mono text-[11px] tabular-nums text-app-muted"
        >
          {GRID_RATIOS.map((ratio) => (
            <span key={ratio}>
              {maxRevenue > 0
                ? formatCompactVnd(maxRevenue * ratio)
                : ratio === 0
                  ? '0 ₫'
                  : '—'}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1 overflow-x-auto pb-1">
          <div
            className="relative flex h-60 items-end gap-2 border-b border-l border-app-border px-3 pb-8 pt-2"
            style={{ minWidth: `${Math.max(items.length * 64, 320)}px` }}
          >
            {GRID_RATIOS.slice(0, 4).map((ratio) => (
              <div
                key={ratio}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-app-border"
                style={{ top: `${(1 - ratio) * 196 + 8}px` }}
              />
            ))}

            {items.map((item) => {
              const formattedPeriod = formatRevenuePeriodLabel(item.period, timeFrame);
              // Tính chiều cao cột (%) an toàn kể cả khi mọi doanh thu đều bằng 0.
              const heightPercent =
                maxRevenue > 0 && item.revenue > 0
                  ? Math.max(4, Math.round((item.revenue / maxRevenue) * 100))
                  : 0;
              const isHighlighted = highlightedItem?.period === item.period;

              return (
                <div
                  key={item.period}
                  className="relative z-10 flex h-full min-w-[52px] flex-1 flex-col items-center justify-end"
                >
                  <button
                    type="button"
                    aria-label={`${formattedPeriod}: ${formatCurrencyVnd(item.revenue)}`}
                    onMouseEnter={() => setActivePeriodKey(item.period)}
                    onFocus={() => setActivePeriodKey(item.period)}
                    onClick={() => setActivePeriodKey(item.period)}
                    className="group flex h-full w-full cursor-pointer flex-col items-center justify-end rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span className="mb-1 font-mono text-[10px] tabular-nums text-app-muted opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                      {formatCompactVnd(item.revenue)}
                    </span>
                    <div className="flex h-[180px] w-full items-end justify-center px-1.5">
                      <div
                        className={cn(
                          'w-full max-w-[36px] rounded-t-md transition-[height,background-color] duration-200',
                          heightPercent === 0
                            ? 'h-[2px] bg-app-border-strong'
                            : isHighlighted
                              ? 'bg-brand'
                              : 'bg-brand/75 group-hover:bg-brand',
                        )}
                        style={heightPercent > 0 ? { height: `${heightPercent}%` } : undefined}
                      />
                    </div>
                  </button>

                  <span
                    title={formattedPeriod}
                    className="absolute -bottom-7 w-full truncate text-center text-[11px] font-medium text-app-secondary"
                  >
                    {formattedPeriod}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
