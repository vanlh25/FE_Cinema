import { Building2, CircleDollarSign, Film, Ticket } from 'lucide-react';
import { AppApiError } from '../../../core/types/api.types';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { formatIntegerVi } from '../services/statisticsService';
import type { DashboardSummaryData } from '../types/dashboard.types';

// Props nhận trạng thái truy vấn tổng quan từ hook useAdminDashboard.
interface SummaryKpiGridProps {
  // Dữ liệu 4 chỉ số tổng hợp từ GET /statistics/summary.
  data: DashboardSummaryData | undefined;
  // Cờ đang tải lần đầu.
  isPending: boolean;
  // Cờ gặp lỗi khi gọi API.
  isError: boolean;
  // Đối tượng lỗi gốc để hiển thị thông điệp thân thiện.
  error: unknown;
  // Hàm thử lại độc lập cho khối KPI tổng quan.
  onRetry: () => void;
}

/**
 * Khối 4 thẻ KPI tổng quan toàn hệ thống (Doanh thu, Vé đã bán, Rạp chiếu, Phim đang chiếu).
 *
 * @param props Dữ liệu, trạng thái tải/lỗi và hàm thử lại của khối tổng quan
 * @returns Lưới 4 thẻ KPI gọn gàng theo Clean Light Mode
 */
export function SummaryKpiGrid({
  data,
  isPending,
  isError,
  error,
  onRetry,
}: SummaryKpiGridProps) {
  // Hiển thị 4 khung Skeleton đồng kích thước trong lúc chờ API phản hồi.
  if (isPending) {
    return (
      <div
        aria-label="Đang tải số liệu tổng quan"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card"
          >
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="mt-3 h-7 w-36" />
            <SkeletonBlock className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>
    );
  }

  // Nếu API tổng quan lỗi, chỉ báo lỗi ở khối này mà không chặn biểu đồ hoặc bảng phim.
  if (isError || !data) {
    const message =
      error instanceof AppApiError
        ? error.message
        : 'Không thể tải số liệu tổng quan lúc này.';
    return (
      <ErrorState
        title="Không thể tải chỉ số tổng quan"
        message={message}
        onRetry={onRetry}
      />
    );
  }

  // Cấu hình 4 thẻ KPI tương ứng đúng 4 trường từ Backend (ghi rõ đơn vị và phạm vi toàn hệ thống).
  const cards = [
    {
      key: 'revenue',
      label: 'Tổng doanh thu',
      value: formatCurrencyVnd(data.revenue),
      helper: 'Đơn đã thanh toán (VND)',
      icon: CircleDollarSign,
      iconTone: 'bg-brand-soft-light text-brand-text-light',
    },
    {
      key: 'tickets',
      label: 'Tổng vé đã bán',
      value: `${formatIntegerVi(data.tickets)} vé`,
      helper: 'Không tính vé đã hủy',
      icon: Ticket,
      iconTone: 'bg-surface-success-bg text-surface-success-text',
    },
    {
      key: 'cinemas',
      label: 'Hệ thống cụm rạp',
      value: `${formatIntegerVi(data.cinemas)} rạp`,
      helper: 'Tổng số rạp đã khai báo',
      icon: Building2,
      iconTone: 'bg-surface-info-bg text-surface-info-text',
    },
    {
      key: 'activeMovies',
      label: 'Phim đang chiếu',
      value: `${formatIntegerVi(data.activeMovies)} phim`,
      helper: 'Trạng thái đang chiếu hiện hành',
      icon: Film,
      iconTone: 'bg-surface-vip-soft text-surface-vip-text',
    },
  ] as const;

  return (
    <section aria-labelledby="dashboard-summary-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="dashboard-summary-heading"
          className="text-base font-semibold text-app-text"
        >
          Tổng quan toàn hệ thống
        </h2>
        <p className="text-xs text-app-muted">
          Số liệu tích lũy toàn hệ thống, không phụ thuộc bộ lọc ngày bên dưới
        </p>
      </div>

      {/* Lưới 4 thẻ KPI thích nghi 1 cột (mobile), 2 cột (tablet) và 4 cột (desktop) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.key}
              className="min-w-0 rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-app-secondary">
                  {card.label}
                </p>
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.iconTone}`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
              </div>
              <p className="mt-3 truncate font-mono text-2xl font-bold tracking-tight tabular-nums text-app-text">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-app-muted">{card.helper}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
