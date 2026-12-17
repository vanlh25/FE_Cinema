import { Clock, Ticket } from 'lucide-react';
import { ESeatCategory } from '../../core/types/seat.types';
import {
  cn,
  formatCountdown,
  formatCurrencyVnd,
} from '../../core/utils/formatters';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { PREVIEW_SEAT_CATEGORY_LABELS, type IPreviewSeat } from './previewData';

// Props cho thẻ tóm tắt đơn đặt vé & đồng hồ đếm ngược giữ ghế
interface ISeatPreviewSummaryCardProps {
  // Danh sách ghế đang được người xem chọn
  selectedSeats: readonly IPreviewSeat[];
  // Giới hạn tối đa số ghế trên một đơn
  maxSeats: number;
  // Tổng tiền tạm tính theo VND
  totalAmount: number;
  // Số giây giữ ghế còn lại của đồng hồ đếm ngược
  remainingSeconds: number;
}

/**
 * Thẻ tóm tắt đơn đặt vé đặt ở cột phải sơ đồ ghế mẫu trên /ui-preview.
 * Hiển thị đồng hồ đếm ngược giữ ghế bằng JetBrains Mono tabular-nums, danh sách ghế và tổng tiền VND.
 *
 * @param props Chứa danh sách ghế đang chọn, tổng tiền và số giây giữ ghế còn lại
 * @returns Thẻ tóm tắt đơn nền cinema-elevated gọn gàng
 */
export function SeatPreviewSummaryCard({
  selectedSeats,
  maxSeats,
  totalAmount,
  remainingSeconds,
}: ISeatPreviewSummaryCardProps) {
  // Render thẻ tóm tắt đơn với nút tiếp tục chọn bắp nước ở chân thẻ
  return (
    <aside className="flex flex-col justify-between gap-5 rounded-xl border border-cinema-border bg-cinema-elevated p-5">
      <div className="space-y-4">
        {/* Thanh đếm ngược giữ ghế bằng font monospace tabular-nums */}
        <div className="flex items-center justify-between rounded-lg border border-cinema-border bg-cinema-surface px-3.5 py-2.5">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-cinema-secondary">
            <Clock
              className="h-4 w-4 text-brand-text-dark"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Thời gian giữ ghế
          </span>
          <span
            data-testid="seat-hold-countdown"
            className={cn(
              'font-mono text-base font-semibold font-tabular',
              remainingSeconds <= 120
                ? 'text-surface-warning-text'
                : 'text-brand-text-dark',
            )}
          >
            {formatCountdown(remainingSeconds)}
          </span>
        </div>

        {/* Thông tin suất chiếu đang chọn */}
        <div className="space-y-1 border-b border-cinema-border pb-4">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="sm">
              T16
            </Badge>
            <Badge variant="neutral" size="sm">
              IMAX 2D
            </Badge>
          </div>
          <h3 className="pt-1 text-base font-semibold text-cinema-text">
            Đêm Trắng Ở Sài Gòn
          </h3>
          <p className="text-xs text-cinema-secondary">
            CinePulse Quận 1 · Phòng 02 IMAX
          </p>
          <p className="font-mono text-xs text-cinema-muted font-tabular">
            20:15 · Thứ Năm, 17/12/2026
          </p>
        </div>

        {/* Danh sách ghế đang chọn kèm loại ghế và đơn giá từng ghế */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-cinema-secondary">
            <span>Ghế đã chọn</span>
            <span className="font-mono font-tabular">
              {selectedSeats.length}/{maxSeats}
            </span>
          </div>

          {selectedSeats.length > 0 ? (
            <ul className="space-y-2">
              {selectedSeats.map((seat) => (
                <li
                  key={seat.code}
                  className="flex items-center justify-between rounded-lg border border-cinema-border bg-cinema-surface px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-cinema-text font-tabular">
                      {seat.code}
                    </span>
                    <Badge
                      variant={
                        seat.category === ESeatCategory.VIP
                          ? 'vip'
                          : seat.category === ESeatCategory.COUPLE
                            ? 'brand'
                            : 'neutral'
                      }
                      size="sm"
                    >
                      {PREVIEW_SEAT_CATEGORY_LABELS[seat.category]}
                    </Badge>
                  </div>
                  <span className="font-mono font-medium text-cinema-text font-tabular">
                    {formatCurrencyVnd(seat.price)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed border-cinema-border-strong px-3 py-4 text-center text-xs text-cinema-muted">
              Chưa chọn ghế nào. Hãy bấm vào ghế trống trên sơ đồ bên trái.
            </p>
          )}
        </div>
      </div>

      {/* Khu vực tổng cộng và nút tiếp tục thanh toán */}
      <div className="space-y-3 border-t border-cinema-border pt-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-cinema-secondary">Tạm tính</span>
          <span
            data-testid="seat-preview-total"
            className="font-mono text-xl font-bold text-cinema-text font-tabular"
          >
            {formatCurrencyVnd(totalAmount)}
          </span>
        </div>
        <Button
          variant="primary"
          size="lg"
          isFullWidth
          disabled={selectedSeats.length === 0}
          leftIcon={<Ticket className="h-4 w-4" strokeWidth={1.75} />}
        >
          Tiếp tục chọn bắp nước
        </Button>
      </div>
    </aside>
  );
}
