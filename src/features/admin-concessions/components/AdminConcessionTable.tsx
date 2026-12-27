import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Popcorn,
  Power,
  Trash2,
} from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import {
  LOW_STOCK_THRESHOLD,
  type AdminConcessionProduct,
} from '../types/adminConcessions.types';

// Props cho bảng danh sách bắp nước & tồn kho.
interface AdminConcessionTableProps {
  products: AdminConcessionProduct[];
  pagination?: IPaginationMeta;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  hasActiveFilters: boolean;
  // Đang xem kho của một rạp hay tổng mọi rạp.
  isSingleCinema: boolean;
  togglingProductId: number | null;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onEdit: (product: AdminConcessionProduct) => void;
  onStock: (product: AdminConcessionProduct) => void;
  onToggleActive: (product: AdminConcessionProduct) => void;
  onDelete: (product: AdminConcessionProduct) => void;
  onCreate: () => void;
  onClearFilters: () => void;
}

/** Bảng quản lý sản phẩm bắp nước, combo, tồn kho và trạng thái kinh doanh. */
export function AdminConcessionTable({
  products,
  pagination,
  isLoading,
  isError,
  errorMessage,
  hasActiveFilters,
  isSingleCinema,
  togglingProductId,
  onRetry,
  onPageChange,
  onEdit,
  onStock,
  onToggleActive,
  onDelete,
  onCreate,
  onClearFilters,
}: AdminConcessionTableProps) {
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
        title="Không thể tải danh sách bắp nước"
        message={errorMessage ?? 'Đã xảy ra lỗi khi đọc danh sách sản phẩm bắp nước.'}
        onRetry={onRetry}
      />
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<Popcorn className="h-7 w-7" strokeWidth={1.75} />}
        title={
          hasActiveFilters
            ? 'Không tìm thấy sản phẩm phù hợp'
            : 'Chưa có sản phẩm bắp nước nào'
        }
        description={
          hasActiveFilters
            ? 'Thử đổi từ khóa hoặc bật hiển thị cả món đã ngừng bán.'
            : 'Thêm các món bắp, nước uống và combo kèm số lượng tồn kho để mở bán.'
        }
        action={
          hasActiveFilters ? (
            <Button type="button" variant="secondary" onClick={onClearFilters}>
              Xóa bộ lọc
            </Button>
          ) : (
            <Button type="button" onClick={onCreate}>
              Thêm sản phẩm
            </Button>
          )
        }
      />
    );
  }

  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalItems = pagination?.totalItems ?? products.length;

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Sản phẩm / Combo</th>
              <th className="px-4 py-3">Giá bán (VND)</th>
              <th className="px-4 py-3">{isSingleCinema ? 'Tồn kho tại rạp' : 'Tổng tồn các rạp'}</th>
              <th className="px-4 py-3">Kinh doanh</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {products.map((product) => {
              const isOutOfStock = product.stockQuantity === 0;
              const isLowStock =
                product.stockQuantity > 0 && product.stockQuantity <= LOW_STOCK_THRESHOLD;

              return (
                <tr
                  key={product.id}
                  className="transition-colors duration-150 hover:bg-app-subtle/50"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-app-text">{product.name}</p>
                    {product.description && (
                      <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-app-secondary">
                        {product.description}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3 font-mono font-semibold text-app-text font-tabular">
                    {formatCurrencyVnd(product.price)}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-app-text font-tabular">
                        {product.stockQuantity}
                      </span>
                      {isOutOfStock ? (
                        <Badge variant="danger">Hết hàng</Badge>
                      ) : isLowStock ? (
                        <Badge variant="warning">Sắp hết</Badge>
                      ) : null}
                    </div>
                    {/* Nhập kho nằm ngay dưới số tồn để không làm chật cột thao tác. */}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-1.5"
                        aria-label={`Nhập kho ${product.name}`}
                        leftIcon={<Boxes className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onStock(product)}
                      >
                        Nhập kho
                      </Button>
                  </td>

                  <td className="px-4 py-3">
                    <Badge variant={product.isActive ? 'success' : 'neutral'}>
                      {product.isActive ? 'Đang bán' : 'Ngừng bán'}
                    </Badge>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={togglingProductId === product.id}
                        leftIcon={<Power className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onToggleActive(product)}
                      >
                        {product.isActive ? 'Ngừng bán' : 'Mở bán'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Sửa ${product.name}`}
                        leftIcon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onEdit(product)}
                      >
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Xóa ${product.name}`}
                        className="text-surface-danger-text hover:bg-surface-danger-bg"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onDelete(product)}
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
          Tổng <strong className="text-app-text">{totalItems}</strong> sản phẩm · Trang{' '}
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
