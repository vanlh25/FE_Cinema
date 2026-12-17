import { Clock, X } from 'lucide-react';
import { memo } from 'react';
import { ESeatCategory } from '../../core/types/seat.types';
import { cn, formatCurrencyVnd } from '../../core/utils/formatters';
import { PREVIEW_SEAT_CATEGORY_LABELS, type IPreviewSeat } from './previewData';

// Props cho từng ô ghế độc lập bọc React.memo tránh re-render toàn sơ đồ
interface IPreviewSeatCellProps {
  // Dữ liệu cấu hình của ghế
  seat: IPreviewSeat;
  // Cờ báo ghế này hiện đang nằm trong danh sách ghế khách đã chọn hay không
  isSelected: boolean;
  // Hàm bật/tắt chọn ghế có tham chiếu ổn định nhờ useCallback
  onToggleSeat: (seatCode: string) => void;
}

/**
 * Component từng ô ghế tối ưu hiệu năng bằng React.memo: khi bấm chọn hoặc bỏ 1 ghế,
 * chỉ đúng ô ghế đó re-render thay vì vẽ lại toàn bộ lưới phòng chiếu.
 */
export const PreviewSeatCell = memo(function PreviewSeatCell({
  seat,
  isSelected,
  onToggleSeat,
}: IPreviewSeatCellProps) {
  // Xác định ghế có phải ghế đôi chiều rộng gấp đôi hay không
  const isCouple = seat.category === ESeatCategory.COUPLE;
  // Ghế đang bị người khác giữ hoặc đã bán đều không được bấm chọn
  const isDisabled = seat.baseStatus !== 'AVAILABLE';

  // Chọn bộ màu nền, viền và chữ theo đúng 6 Semantic Seat Tokens
  const stateClassName = (() => {
    if (seat.baseStatus === 'SOLD') {
      return 'cursor-not-allowed border-seat-sold-border bg-seat-sold-fill text-seat-sold-text';
    }
    if (seat.baseStatus === 'HELD') {
      return 'cursor-not-allowed border-dashed border-seat-held-border bg-seat-held-fill text-seat-held-text';
    }
    if (isSelected) {
      return 'cursor-pointer border-seat-selected-border bg-seat-selected-fill text-seat-selected-text shadow-sm';
    }
    if (seat.category === ESeatCategory.COUPLE) {
      return 'cursor-pointer border-seat-couple-border bg-seat-couple-fill text-seat-couple-text hover:border-seat-couple-hover-border hover:bg-seat-couple-hover-fill';
    }
    if (seat.category === ESeatCategory.VIP) {
      return 'cursor-pointer border-seat-vip-border bg-seat-vip-fill text-seat-vip-text hover:border-seat-vip-hover-border hover:bg-seat-vip-hover-fill';
    }
    return 'cursor-pointer border-seat-standard-border bg-seat-standard-fill text-seat-standard-text hover:border-seat-standard-hover-border hover:bg-seat-standard-hover-fill';
  })();

  // Nhãn mô tả trạng thái rõ ràng cho trình đọc màn hình (accessibility)
  const seatAriaLabel = `Ghế ${seat.code}, loại ${PREVIEW_SEAT_CATEGORY_LABELS[seat.category]}, ${
    seat.baseStatus === 'SOLD'
      ? 'đã bán'
      : seat.baseStatus === 'HELD'
        ? 'đang có người giữ'
        : isSelected
          ? 'đang chọn'
          : `còn trống, giá ${formatCurrencyVnd(seat.price)}`
  }`;

  // Render nút ghế với hình dáng ghế rạp (bo đỉnh lớn, bo chân nhỏ) và phản hồi nhấn nhẹ
  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-pressed={isSelected}
      aria-label={seatAriaLabel}
      onClick={() => onToggleSeat(seat.code)}
      className={cn(
        'relative inline-flex h-9 items-center justify-center rounded-t-lg rounded-b-[4px] border font-mono text-xs font-semibold font-tabular',
        'transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.96]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-cinema-surface',
        isCouple ? 'w-[84px] sm:w-[96px]' : 'w-9 sm:w-10',
        stateClassName,
      )}
    >
      {/* Ký hiệu X khi đã bán, đồng hồ nhỏ khi người khác đang giữ, hoặc mã ghế khi có thể chọn */}
      {seat.baseStatus === 'SOLD' ? (
        <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
      ) : seat.baseStatus === 'HELD' ? (
        <span className="inline-flex items-center gap-0.5 text-[10px]">
          <Clock className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
          <span>{seat.code}</span>
        </span>
      ) : (
        <span>{seat.code}</span>
      )}

      {/* Vạch chân ghế màu Vàng Amber cho ghế VIP khi còn trống để tăng phân biệt tức thì */}
      {seat.category === ESeatCategory.VIP &&
        seat.baseStatus === 'AVAILABLE' &&
        !isSelected && (
          <span
            aria-hidden="true"
            className="absolute bottom-0.5 h-0.5 w-4 rounded-full bg-vip"
          />
        )}
    </button>
  );
});
