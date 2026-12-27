import { BarChart3, RotateCcw, Table2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppApiError } from '../../../core/types/api.types';
import { cn, formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { formatRevenuePeriodLabel } from '../services/statisticsService';
import {
  REVENUE_TIME_FRAME_LABELS,
  type DashboardFilterQuery,
  type RevenueStatisticItem,
  type RevenueTimeFrame,
} from '../types/dashboard.types';
import { RevenuePeriodBarChart } from './RevenuePeriodBarChart';

// Props điều khiển biểu đồ và bộ lọc doanh thu theo kỳ.
interface RevenueChartSectionProps {
  // Bộ lọc đang được đồng bộ trên URL.
  query: Pick<DashboardFilterQuery, 'timeFrame' | 'startDate' | 'endDate'>;
  // Thông báo lỗi khi ngày bắt đầu lớn hơn ngày kết thúc.
  dateRangeError: string | null;
  // Mảng doanh thu theo từng kỳ trả về từ GET /statistics/revenue.
  items: RevenueStatisticItem[] | undefined;
  // Trạng thái tải dữ liệu biểu đồ.
  isPending: boolean;
  // Cờ lỗi từ truy vấn doanh thu.
  isError: boolean;
  // Đối tượng lỗi gốc.
  error: unknown;
  // Đổi khung gom nhóm (day/week/month/year).
  onTimeFrameChange: (timeFrame: RevenueTimeFrame) => void;
  // Cập nhật khoảng ngày lọc.
  onDateChange: (patch: { startDate?: string; endDate?: string }) => void;
  // Đặt lại bộ lọc doanh thu về mặc định.
  onReset: () => void;
  // Thử tải lại khi API gặp sự cố.
  onRetry: () => void;
}

// Danh sách khóa khung thời gian cố định để render tab lọc theo thứ tự tự nhiên.
const TIME_FRAMES: readonly RevenueTimeFrame[] = ['day', 'week', 'month', 'year'];

/**
 * Khối thống kê doanh thu theo kỳ gồm thanh lọc khung thời gian/khoảng ngày,
 * biểu đồ cột và chế độ xem bảng đối chiếu chi tiết.
 *
 * @param props Dữ liệu kỳ thống kê, bộ lọc và các hàm callback cập nhật URL
 * @returns Khối doanh thu chuẩn Clean Light Mode
 */
export function RevenueChartSection({
  query,
  dateRangeError,
  items,
  isPending,
  isError,
  error,
  onTimeFrameChange,
  onDateChange,
  onReset,
  onRetry,
}: RevenueChartSectionProps) {
  // Cho phép chuyển giữa biểu đồ cột trực quan và bảng số liệu chi tiết.
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  // Tính tổng doanh thu trong bộ lọc hiện tại và giá trị lớn nhất để dựng thang trục Y.
  const { totalRevenueInRange, maxRevenue } = useMemo(() => {
    const safeList = items ?? [];
    let total = 0;
    let peak = 0;
    for (const item of safeList) {
      total += item.revenue;
      if (item.revenue > peak) peak = item.revenue;
    }
    return { totalRevenueInRange: total, maxRevenue: peak };
  }, [items]);

  const hasCustomFilter =
    query.timeFrame !== 'month' || Boolean(query.startDate) || Boolean(query.endDate);

  return (
    <section
      aria-labelledby="revenue-chart-heading"
      className="min-w-0 rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card"
    >
      <div className="flex flex-col gap-4 border-b border-app-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="revenue-chart-heading" className="text-base font-semibold text-app-text">
            Biểu đồ doanh thu theo kỳ
          </h2>
          <p className="mt-0.5 text-xs text-app-muted">
            Đơn vị: VND · Chỉ tính các đơn hàng đã thanh toán hoàn tất (giờ Việt Nam)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Khung thời gian thống kê"
            className="flex flex-wrap gap-1 rounded-lg border border-app-border bg-app-bg p-1"
          >
            {TIME_FRAMES.map((frame) => {
              const isSelected = query.timeFrame === frame;
              return (
                <button
                  key={frame}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onTimeFrameChange(frame)}
                  className={cn(
                    'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    isSelected
                      ? 'bg-brand text-white'
                      : 'text-app-secondary hover:bg-app-surface hover:text-app-text',
                  )}
                >
                  {REVENUE_TIME_FRAME_LABELS[frame]}
                </button>
              );
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode((prev) => (prev === 'chart' ? 'table' : 'chart'))}
            leftIcon={
              viewMode === 'chart' ? (
                <Table2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.75} />
              )
            }
          >
            {viewMode === 'chart' ? 'Xem bảng' : 'Xem biểu đồ'}
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-app-secondary">
            Từ ngày
            <input
              type="date"
              value={query.startDate}
              max={query.endDate || undefined}
              onChange={(event) => onDateChange({ startDate: event.currentTarget.value })}
              className="h-9 rounded-lg border border-app-border-strong bg-app-surface px-2.5 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-app-secondary">
            Đến ngày
            <input
              type="date"
              value={query.endDate}
              min={query.startDate || undefined}
              onChange={(event) => onDateChange({ endDate: event.currentTarget.value })}
              className="h-9 rounded-lg border border-app-border-strong bg-app-surface px-2.5 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>
          {hasCustomFilter && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              Đặt lại kỳ
            </Button>
          )}
        </div>

        {dateRangeError === null && !isPending && !isError && items && (
          <div className="rounded-lg bg-app-subtle px-3 py-2 text-right">
            <span className="block text-[11px] text-app-muted">Tổng doanh thu các kỳ hiển thị</span>
            <span className="font-mono text-sm font-bold tabular-nums text-app-text">
              {formatCurrencyVnd(totalRevenueInRange)}
            </span>
          </div>
        )}
      </div>

      {dateRangeError ? (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-surface-danger-text/30 bg-surface-danger-bg px-4 py-3 text-sm text-surface-danger-text"
        >
          {dateRangeError}
        </div>
      ) : isPending ? (
        <div aria-label="Đang tải biểu đồ doanh thu" className="mt-6 space-y-3">
          <SkeletonBlock className="h-5 w-48" />
          <SkeletonBlock className="h-64 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <div className="mt-5">
          <ErrorState
            title="Không thể tải dữ liệu doanh thu"
            message={
              error instanceof AppApiError
                ? error.message
                : 'Vui lòng kiểm tra kết nối máy chủ và thử lại.'
            }
            onRetry={onRetry}
          />
        </div>
      ) : !items || items.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="Chưa có doanh thu trong kỳ đã chọn"
            description="Không ghi nhận đơn đặt vé nào đã thanh toán trong khoảng thời gian này."
            action={
              hasCustomFilter ? (
                <Button variant="outline" size="sm" onClick={onReset}>
                  Xem toàn bộ thời gian
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : viewMode === 'table' ? (
        <div className="mt-5 min-w-0 overflow-x-auto rounded-lg border border-app-border">
          <table className="w-full min-w-[360px] text-left text-sm">
            <thead className="bg-app-subtle text-xs font-semibold text-app-secondary">
              <tr>
                <th className="px-4 py-3">Kỳ thống kê</th>
                <th className="px-4 py-3 text-right">Doanh thu (VND)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-app-border">
              {items.map((item) => (
                <tr key={item.period} className="hover:bg-app-bg">
                  <td className="px-4 py-2.5 font-medium text-app-text">
                    {formatRevenuePeriodLabel(item.period, query.timeFrame)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-app-text">
                    {formatCurrencyVnd(item.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <RevenuePeriodBarChart
          items={items}
          timeFrame={query.timeFrame}
          maxRevenue={maxRevenue}
        />
      )}
    </section>
  );
}
