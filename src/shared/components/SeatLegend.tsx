import { Clock, X } from 'lucide-react';
import { ESeatDisplayState } from '../../core/types/seat.types';
import { cn } from '../../core/utils/formatters';

// Mô tả từng mục chú thích trong thanh chú thích 6 trạng thái ghế
interface ISeatLegendItem {
  // Mã trạng thái ghế chuẩn của hệ thống
  state: ESeatDisplayState;
  // Nhãn tiếng Việt tự nhiên hiển thị cho người xem
  label: string;
  // Lớp style màu sắc & viền khớp chính xác với từng ô ghế trên sơ đồ
  swatchClassName: string;
  // Cờ đánh dấu ô mẫu rộng gấp đôi dành riêng cho Ghế đôi Sweetbox
  isDoubleWidth?: boolean;
  // Cờ hiển thị biểu tượng đồng hồ nhỏ cho trạng thái đang giữ tạm
  hasClockCue?: boolean;
  // Cờ hiển thị dấu X nhỏ cho trạng thái đã bán hoặc bảo trì
  hasCrossCue?: boolean;
  // Cờ hiển thị vạch vàng chân ghế cho ghế VIP
  hasVipStripe?: boolean;
}

// Danh sách cố định đủ 7 trạng thái ghế semantic
const SEAT_LEGEND_ITEMS: readonly ISeatLegendItem[] = [
  {
    state: ESeatDisplayState.STANDARD,
    label: 'Ghế thường',
    swatchClassName:
      'border-seat-standard-border bg-seat-standard-fill text-seat-standard-text',
  },
  {
    state: ESeatDisplayState.VIP,
    label: 'Ghế VIP',
    swatchClassName:
      'border-seat-vip-border bg-seat-vip-fill text-seat-vip-text',
    hasVipStripe: true,
  },
  {
    state: ESeatDisplayState.COUPLE,
    label: 'Ghế đôi',
    swatchClassName:
      'border-seat-couple-border bg-seat-couple-fill text-seat-couple-text',
    isDoubleWidth: true,
  },
  {
    state: ESeatDisplayState.SELECTED,
    label: 'Đang chọn',
    swatchClassName:
      'border-seat-selected-border bg-seat-selected-fill text-seat-selected-text',
  },
  {
    state: ESeatDisplayState.HELD,
    label: 'Đang có người giữ',
    swatchClassName:
      'border-dashed border-seat-held-border bg-seat-held-fill text-seat-held-text',
    hasClockCue: true,
  },
  {
    state: ESeatDisplayState.SOLD,
    label: 'Đã bán',
    swatchClassName:
      'border-seat-sold-border bg-seat-sold-fill text-seat-sold-text',
    hasCrossCue: true,
  },
  {
    state: ESeatDisplayState.MAINTENANCE,
    label: 'Bảo trì',
    swatchClassName:
      'border-[var(--seat-maintenance-border)] bg-[var(--seat-maintenance-fill)] text-[var(--seat-maintenance-text)]',
    hasCrossCue: true,
  },
];

// Props của thanh chú thích sơ đồ ghế
interface ISeatLegendProps {
  // Lớp CSS bổ sung để căn lề phù hợp từng màn hình (Chọn ghế khách / POS / Preview)
  className?: string;
}

/**
 * Thanh chú thích 6 trạng thái ghế dùng chung cho màn chọn ghế khách hàng, POS tại quầy
 * và trang xem thử Design System. Phân biệt rõ cả màu sắc lẫn viền/hình khối.
 *
 * @param props Chứa className tùy chỉnh vị trí
 * @returns Danh sách 6 biểu tượng ghế kèm nhãn tiếng Việt ngắn gọn
 */
export function SeatLegend({ className }: ISeatLegendProps) {
  // Render danh sách chú thích bọc flex-wrap tự động xuống dòng gọn trên màn hình nhỏ
  return (
    <ul
      aria-label="Chú thích trạng thái ghế"
      className={cn(
        'flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-xs text-theater-secondary',
        className,
      )}
    >
      {SEAT_LEGEND_ITEMS.map((item) => (
        <li key={item.state} className="inline-flex items-center gap-2">
          {/* Ô ghế thu nhỏ mô phỏng y hệt hình dáng và màu sắc trên sơ đồ ghế thật */}
          <span
            aria-hidden="true"
            className={cn(
              'relative inline-flex h-6 items-center justify-center rounded-t-md rounded-b-[3px] border text-[10px] font-semibold',
              item.isDoubleWidth ? 'w-10' : 'w-6',
              item.swatchClassName,
            )}
          >
            {/* Vạch nhấn vàng đáy ghế đặc trưng cho ghế VIP */}
            {item.hasVipStripe && (
              <span className="absolute bottom-0.5 h-0.5 w-3 rounded-full bg-vip" />
            )}
            {/* Đường ngăn nhẹ chính giữa mô tả 2 vị trí của ghế đôi */}
            {item.isDoubleWidth && (
              <span className="h-3 w-px bg-seat-couple-border/70" />
            )}
            {/* Biểu tượng đồng hồ nhỏ báo hiệu ghế đang được khách khác giữ tạm */}
            {item.hasClockCue && (
              <Clock className="h-3 w-3" strokeWidth={2} />
            )}
            {/* Dấu X nhỏ báo hiệu ghế đã bán (nền tối) hoặc bảo trì (nền đỏ) không thể chọn */}
            {item.hasCrossCue && <X className="h-3 w-3" strokeWidth={2} />}
          </span>

          {/* Nhãn tiếng Việt dễ hiểu cho người xem */}
          <span className="whitespace-nowrap">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
