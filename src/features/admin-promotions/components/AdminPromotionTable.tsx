import { formatDateOnly } from '../../../shared/utils/publicSchedule';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Power,
  TicketPercent,
  Trash2,
} from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { describePromotionConditions } from '../../../shared/utils/promotionConditions';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { getTodayVietnamDate } from '../../admin-showtimes/services/adminShowtimesService';
import type { AdminPromotionRecord } from '../types/adminPromotions.types';

// Props cho bảng danh sách khuyến mãi và voucher.
interface AdminPromotionTableProps {
  promotions: AdminPromotionRecord[];
  pagination?: IPaginationMeta;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  togglingPromotionId: number | null;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onEdit: (promotion: AdminPromotionRecord) => void;
  onToggleActive: (promotion: AdminPromotionRecord) => void;
  onDelete: (promotion: AdminPromotionRecord) => void;
  onCreate: () => void;
}

/** Bảng danh sách mã khuyến mãi và voucher với mức giảm, điều kiện phim, hạn VN và lượt dùng. */
export function AdminPromotionTable({
  promotions,
  pagination,
  isLoading,
  isError,
  errorMessage,
  togglingPromotionId,
  onRetry,
  onPageChange,
  onEdit,
  onToggleActive,
  onDelete,
  onCreate,
}: AdminPromotionTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonBlock key={index} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách khuyến mãi"
        message={errorMessage ?? 'Đã xảy ra lỗi khi đọc danh sách khuyến mãi.'}
        onRetry={onRetry}
      />
    );
  }

  if (promotions.length === 0) {
    return (
      <EmptyState
        icon={<TicketPercent className="h-7 w-7" strokeWidth={1.75} />}
        title="Chưa có chương trình khuyến mãi nào"
        description="Tạo mã giảm giá theo phần trăm hoặc số tiền cố định để khách hàng áp dụng khi thanh toán."
        action={
          <Button type="button" onClick={onCreate}>
            Tạo mã khuyến mãi
          </Button>
        }
      />
    );
  }

  const todayVn = getTodayVietnamDate();
  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalItems = pagination?.totalItems ?? promotions.length;

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Mã &amp; Mô tả</th>
              <th className="px-4 py-3">Mức giảm</th>
              <th className="px-4 py-3">Điều kiện</th>
              <th className="px-4 py-3">Thời hạn (giờ VN)</th>
              <th className="px-4 py-3">Lượt dùng</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {promotions.map((promo) => {
              const startKey = promo.startDate.slice(0, 10);
              const endKey = promo.endDate.slice(0, 10);
              const isExpired = endKey < todayVn;
              const isUpcoming = startKey > todayVn;
              const isUsageExhausted =
                promo.maxUsage !== null && promo.usedCount >= promo.maxUsage;

              return (
                <tr
                  key={promo.id}
                  className="transition-colors duration-150 hover:bg-app-subtle/50"
                >
                  <td className="px-4 py-3">
                    <p className="font-mono text-sm font-bold text-app-text">{promo.code}</p>
                    {promo.description && (
                      <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-app-secondary">
                        {promo.description}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-brand font-tabular">
                      {promo.discountType === 'PERCENTAGE'
                        ? `-${promo.discountValue}%`
                        : `-${formatCurrencyVnd(promo.discountValue)}`}
                    </p>
                    <p className="text-xs text-app-muted">
                      {promo.discountType === 'PERCENTAGE' ? 'Giảm phần trăm' : 'Giảm tiền mặt'}
                    </p>
                  </td>

                  <td className="px-4 py-3 text-xs text-app-secondary">
                    {promo.movieId ? (
                      <span className="font-medium text-app-text">
                        {promo.movie?.title ?? `Phim #${promo.movieId}`}
                      </span>
                    ) : (
                      <span>Tất cả phim</span>
                    )}
                    {describePromotionConditions(promo).map((line) => <p key={line} className="mt-0.5">{line}</p>)}
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-mono text-xs text-app-text font-tabular">
                      {formatDateOnly(promo.startDate)} – {formatDateOnly(promo.endDate)}
                    </p>
                    {isExpired ? (
                      <Badge variant="danger" className="mt-1">
                        Đã hết hạn
                      </Badge>
                    ) : isUpcoming ? (
                      <Badge variant="info" className="mt-1">
                        Sắp áp dụng
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-app-muted">Hết 23:59 ngày cuối</span>
                    )}
                  </td>

                  <td className="px-4 py-3 font-mono text-xs font-tabular">
                    <span className="font-semibold text-app-text">{promo.usedCount}</span>
                    <span className="text-app-muted">
                      /{promo.maxUsage !== null ? promo.maxUsage : '∞'}
                    </span>
                    {isUsageExhausted && (
                      <div className="mt-1">
                        <Badge variant="warning">Hết lượt</Badge>
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <Badge variant={promo.isActive ? 'success' : 'neutral'}>
                      {promo.isActive ? 'Đang áp dụng' : 'Ngừng áp dụng'}
                    </Badge>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={togglingPromotionId === promo.id}
                        leftIcon={<Power className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onToggleActive(promo)}
                      >
                        {promo.isActive ? 'Ngừng' : 'Bật lại'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Sửa mã ${promo.code}`}
                        leftIcon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onEdit(promo)}
                      >
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Xóa mã ${promo.code}`}
                        className="text-surface-danger-text hover:bg-surface-danger-bg"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onDelete(promo)}
                      >
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Thanh phân trang server */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3 text-xs text-app-secondary">
        <p className="font-mono font-tabular">
          Tổng <strong className="text-app-text">{totalItems}</strong> mã khuyến mãi · Trang{' '}
          <strong className="text-app-text">
            {currentPage}/{totalPages}
          </strong>
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Trước
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Sau
          </Button>
        </div>
      </div>
    </div>
  );
}
