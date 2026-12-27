import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';

// Số trang và tổng trang phải lấy từ phản hồi hiện hành của server.
interface MoviePaginationProps {
  // Chỉ cần hai trường phục vụ điều hướng.
  pagination: Pick<IPaginationMeta, 'page' | 'totalPages'>;
  // Thay trang nhưng giữ nguyên bộ lọc trên URL.
  onPageChange: (page: number) => void;
}

/** Điều hướng gọn cho cả màn hình hẹp, không liệt kê hàng trăm số trang. */
export function MoviePagination({ pagination, onPageChange }: MoviePaginationProps) {
  // Không chiếm chỗ khi không có trang nào khác để đi tới.
  if (pagination.totalPages <= 1) return null;

  // Hiển thị thứ tự hiện tại giữa hai nút có vùng chạm đủ lớn.
  return (
    <nav aria-label="Phân trang phim" className="mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-app-border pt-5">
      <Button
        variant="outline"
        className="min-h-11"
        disabled={pagination.page <= 1}
        leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={1.75} />}
        onClick={() => onPageChange(pagination.page - 1)}
      >
        Trước
      </Button>
      {/* Đọc cùng số trang thực tế mà API báo về. */}
      <span aria-current="page" className="text-sm tabular-nums text-app-secondary">
        Trang {pagination.page}/{pagination.totalPages}
      </span>
      <Button
        variant="outline"
        className="min-h-11"
        disabled={pagination.page >= pagination.totalPages}
        rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={1.75} />}
        onClick={() => onPageChange(pagination.page + 1)}
      >
        Sau
      </Button>
    </nav>
  );
}
