import type { IPaginationMeta } from '../../core/types/api.types';
import { Button } from './Button';

interface PagerBarProps {
  pagination: IPaginationMeta;
  // Danh từ đếm, ví dụ "đánh giá".
  unit: string;
  onPageChange: (page: number) => void;
}

/** Dòng tổng số và hai nút chuyển trang dưới bảng quản trị. */
export function PagerBar({ pagination, unit, onPageChange }: PagerBarProps) {
  const { page, totalItems } = pagination;
  // Tối thiểu 1 trang để không hiện "1/0".
  const totalPages = Math.max(1, pagination.totalPages);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3 text-xs text-app-secondary">
      <p>Tổng {totalItems.toLocaleString('vi-VN')} {unit} · Trang {page}/{totalPages}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Trước</Button>
        <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Sau</Button>
      </div>
    </div>
  );
}
