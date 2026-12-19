import type { HTMLAttributes } from 'react';
import { cn } from '../../core/utils/formatters';

// Props cho khối Skeleton cơ bản
export interface ISkeletonBlockProps extends HTMLAttributes<HTMLDivElement> {
  // Bo tròn hoàn toàn (ví dụ ảnh đại diện hoặc biểu tượng tròn)
  isCircle?: boolean;
}

/**
 * Khối giữ chỗ Skeleton hiển thị trong lúc tải dữ liệu, khớp màu theo chế độ Dark/Light
 * và tự tắt chuyển động nhấp nháy khi người dùng bật prefers-reduced-motion.
 *
 * @param props Chứa className kích thước và tùy chọn isCircle
 * @returns Thẻ div giữ chỗ tránh nhảy bố cục (CLS)
 */
export function SkeletonBlock({
  isCircle = false,
  className,
  ...restProps
}: ISkeletonBlockProps) {
  // Render khối giữ chỗ màu surface-subtle nhấp nháy nhẹ nhàng
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-surface-subtle',
        isCircle ? 'rounded-full' : 'rounded-lg',
        className,
      )}
      {...restProps}
    />
  );
}

/**
 * Bộ khung giữ chỗ mô phỏng chính xác 1 thẻ Poster phim tỷ lệ 2:3 trên giao diện Khách hàng.
 *
 * @returns Thẻ Skeleton khớp chiều cao poster, tiêu đề và dòng thể loại/thời lượng
 */
export function PosterCardSkeleton() {
  // Render cấu trúc thẻ phim gồm khung poster 2:3 và 2 dòng chữ giả lập
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {/* Khung ảnh poster cố định tỷ lệ 2:3 chống giật bố cục khi ảnh thật tải xong */}
      <SkeletonBlock className="aspect-[2/3] w-full rounded-lg" />
      {/* Khối dòng tiêu đề và thông tin phụ bên dưới poster */}
      <div className="flex flex-col gap-2">
        <SkeletonBlock className="h-4 w-4/5 rounded-md" />
        <SkeletonBlock className="h-3.5 w-3/5 rounded-md" />
      </div>
    </div>
  );
}

// Props cho bộ giữ chỗ hàng bảng dữ liệu quản trị
interface ITableRowsSkeletonProps {
  // Số hàng giả lập cần hiển thị (mặc định 5 hàng)
  rows?: number;
  // Số cột trên mỗi hàng (mặc định 5 cột)
  columns?: number;
}

/**
 * Bộ giữ chỗ các dòng bảng dữ liệu cho khu vực Staff & Admin (Clean Light Mode).
 *
 * @param props Số hàng và số cột cần giả lập
 * @returns Danh sách hàng Skeleton đồng đều kích thước
 */
export function TableRowsSkeleton({
  rows = 5,
  columns = 5,
}: ITableRowsSkeletonProps) {
  // Tạo mảng chỉ số hàng theo số lượng yêu cầu
  const rowIndexes = Array.from({ length: rows }, (_, index) => index);
  // Tạo mảng chỉ số cột trên mỗi hàng
  const columnIndexes = Array.from({ length: columns }, (_, index) => index);

  // Render khung bảng chứa các dòng Skeleton phân cách bởi đường kẻ mảnh
  return (
    <div
      aria-hidden="true"
      className="divide-y divide-surface-border rounded-xl border border-surface-border bg-surface-card"
    >
      {rowIndexes.map((rowIndex) => (
        <div
          key={rowIndex}
          className="grid gap-4 px-4 py-3.5"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          }}
        >
          {columnIndexes.map((colIndex) => (
            <SkeletonBlock
              key={colIndex}
              className={cn(
                'h-4 rounded-md',
                colIndex === 0 ? 'w-3/4' : 'w-2/3',
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
