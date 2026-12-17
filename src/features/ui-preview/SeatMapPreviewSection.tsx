import { RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ESeatCategory } from '../../core/types/seat.types';
import { cn } from '../../core/utils/formatters';
import { Button } from '../../shared/components/Button';
import { SeatLegend } from '../../shared/components/SeatLegend';
import { PreviewSeatCell } from './PreviewSeatCell';
import { SeatPreviewSummaryCard } from './SeatPreviewSummaryCard';
import {
  INITIAL_SELECTED_PREVIEW_SEATS,
  PREVIEW_SEAT_ROWS,
  type IPreviewSeat,
} from './previewData';

// Giới hạn tối đa 8 ghế cho mỗi đơn đặt vé (đồng bộ với BE_Cinema BookingService)
const MAX_PREVIEW_SEATS = 8;
// Thời gian giữ ghế tạm mặc định 10 phút (600 giây)
const INITIAL_HOLD_SECONDS = 10 * 60;

/**
 * Khối 3 của trang /ui-preview: Sơ đồ ghế tương tác thật đủ 6 trạng thái trên Cinema Dark Mode.
 * Cho phép bấm chọn/bỏ chọn thử cả Ghế Thường (A–B), Ghế VIP (C–E) và Ghế Đôi (F),
 * tính tổng tiền realtime và chạy đồng hồ đếm ngược giữ ghế bằng JetBrains Mono tabular-nums.
 *
 * @returns Section xem thử Sơ đồ chọn ghế và Thanh tóm tắt đơn
 */
export function SeatMapPreviewSection() {
  // Tập mã ghế hiện đang được người xem bấm chọn (dùng mảng chuỗi nhỏ, tra cứu O(1) qua Set phái sinh)
  const [selectedCodes, setSelectedCodes] = useState<string[]>([
    ...INITIAL_SELECTED_PREVIEW_SEATS,
  ]);
  // Số giây còn lại của đồng hồ giữ ghế mẫu (đếm ngược từng giây)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    INITIAL_HOLD_SECONDS,
  );
  // Thông báo nhẹ khi chạm giới hạn tối đa 8 ghế/đơn
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  // Bảng tra cứu nhanh O(1) từ mã ghế -> thông tin ghế gốc (khởi tạo 1 lần)
  const seatByCodeMap = useMemo(() => {
    const map = new Map<string, IPreviewSeat>();
    PREVIEW_SEAT_ROWS.forEach((row) => {
      row.forEach((seat) => {
        map.set(seat.code, seat);
      });
    });
    return map;
  }, []);

  // Tập Set mã ghế đang chọn để kiểm tra O(1) khi render từng ô ghế
  const selectedCodeSet = useMemo(
    () => new Set(selectedCodes),
    [selectedCodes],
  );

  // Danh sách chi tiết các ghế đang chọn tính suy dẫn trực tiếp (không lưu state thừa)
  const selectedSeats = useMemo(
    () =>
      selectedCodes
        .map((code) => seatByCodeMap.get(code))
        .filter((seat): seat is IPreviewSeat => seat !== undefined),
    [selectedCodes, seatByCodeMap],
  );

  // Tổng tiền tạm tính cộng dồn từ đơn giá từng ghế đang chọn
  const totalAmount = useMemo(
    () => selectedSeats.reduce((sum, seat) => sum + seat.price, 0),
    [selectedSeats],
  );

  // Đếm ngược thời gian giữ ghế mỗi giây khi có ít nhất 1 ghế đang chọn
  useEffect(() => {
    // Tạm dừng đếm nếu không còn ghế nào đang chọn hoặc đã về 0
    if (selectedCodes.length === 0 || remainingSeconds <= 0) {
      return;
    }
    const timerId = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    // Dọn sạch interval khi unmount tránh rò rỉ bộ nhớ
    return () => window.clearInterval(timerId);
  }, [selectedCodes.length, remainingSeconds]);

  // Hàm bật/tắt chọn ghế ổn định tham chiếu cho các ô ghế React.memo
  const handleToggleSeat = useCallback((seatCode: string): void => {
    setSelectedCodes((prevCodes) => {
      // Nếu ghế đã có trong danh sách thì bỏ chọn và xóa cảnh báo giới hạn
      if (prevCodes.includes(seatCode)) {
        setLimitNotice(null);
        return prevCodes.filter((code) => code !== seatCode);
      }
      // Chặn chọn thêm khi đã đủ 8 ghế tối đa mỗi đơn
      if (prevCodes.length >= MAX_PREVIEW_SEATS) {
        setLimitNotice(`Bạn chỉ có thể chọn tối đa ${MAX_PREVIEW_SEATS} ghế trong một đơn.`);
        return prevCodes;
      }
      // Xóa cảnh báo giới hạn và thêm ghế mới vào danh sách đang chọn
      setLimitNotice(null);
      return [...prevCodes, seatCode];
    });
  }, []);

  // Khôi phục lại ghế mẫu và đồng hồ 10:00 ban đầu
  const handleResetDemo = (): void => {
    setSelectedCodes([...INITIAL_SELECTED_PREVIEW_SEATS]);
    setRemainingSeconds(INITIAL_HOLD_SECONDS);
    setLimitNotice(null);
  };

  // Render khối Sơ đồ ghế tương tác + Bảng tóm tắt đơn ở cột phải
  return (
    <section
      id="seat-map-section"
      data-surface="cinema"
      className="space-y-6 rounded-2xl border border-cinema-border bg-cinema-bg p-6 sm:p-8"
    >
      {/* Tiêu đề khối Sơ đồ ghế */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cinema-border pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-cinema-text">
            Mẫu Sơ đồ ghế tương tác (6 trạng thái Semantic Tokens)
          </h2>
          <p className="mt-1 text-sm text-cinema-secondary">
            Bấm trực tiếp vào Ghế Thường (A–B), Ghế VIP (C–E) hoặc Ghế Đôi (F)
            để kiểm tra trạng thái Đang chọn và tính tổng tiền tức thì.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleResetDemo}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
        >
          Đặt lại sơ đồ
        </Button>
      </div>

      {/* Bố cục 2 cột trên desktop: trái là sơ đồ ghế, phải là bảng tóm tắt đơn & đồng hồ đếm ngược */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Khung chứa màn hình chiếu và lưới ghế hỗ trợ cuộn ngang mượt trên điện thoại nhỏ */}
        <div className="rounded-xl border border-cinema-border bg-cinema-surface p-5 sm:p-6">
          {/* Thanh mô phỏng màn hình chiếu rạp gọn gàng, không glow lòe loẹt */}
          <div className="mx-auto mb-7 max-w-md text-center">
            <div className="h-1.5 w-full rounded-full bg-cinema-border-strong" />
            <p className="mt-2 text-xs font-medium tracking-widest text-cinema-muted">
              MÀN HÌNH CHIẾU · PHÒNG 02 IMAX
            </p>
          </div>

          {/* Vùng cuộn ngang an toàn cho điện thoại hẹp */}
          <div className="overflow-x-auto pb-2">
            <div className="mx-auto flex w-fit flex-col gap-2.5">
              {PREVIEW_SEAT_ROWS.map((row) => {
                // Lấy chữ cái đại diện hàng ghế (A..F)
                const rowLabel = row[0]?.row ?? '';
                // Lấy hạng ghế của hàng để hiển thị ghi chú nhẹ bên phải
                const isCoupleRow = row[0]?.category === ESeatCategory.COUPLE;

                return (
                  <div
                    key={rowLabel}
                    className={cn(
                      'flex items-center gap-3',
                      isCoupleRow && 'mt-2 pt-2 border-t border-cinema-border/70',
                    )}
                  >
                    {/* Ký tự tên hàng ghế căn thẳng hàng bên trái */}
                    <span className="w-5 text-center font-mono text-xs font-semibold text-cinema-muted">
                      {rowLabel}
                    </span>

                    {/* Danh sách các ô ghế trong hàng */}
                    <div className="flex items-center gap-2">
                      {row.map((seat) => (
                        <PreviewSeatCell
                          key={seat.code}
                          seat={seat}
                          isSelected={selectedCodeSet.has(seat.code)}
                          onToggleSeat={handleToggleSeat}
                        />
                      ))}
                    </div>

                    {/* Ký tự tên hàng ghế lặp lại bên phải giúp khách dễ gióng hàng */}
                    <span className="w-5 text-center font-mono text-xs font-semibold text-cinema-muted">
                      {rowLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Thông báo chạm trần 8 ghế/đơn chuẩn aria-live */}
          {limitNotice && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 text-center text-xs font-medium text-surface-warning-text"
            >
              {limitNotice}
            </p>
          )}

          {/* Thanh chú thích đủ 6 trạng thái ghế đặt ngay bên dưới sơ đồ */}
          <div className="mt-6 border-t border-cinema-border pt-5">
            <SeatLegend />
          </div>
        </div>

        {/* Cột phải: Thẻ tóm tắt đơn đặt vé & đồng hồ giữ ghế tách gọn sang SeatPreviewSummaryCard */}
        <SeatPreviewSummaryCard
          selectedSeats={selectedSeats}
          maxSeats={MAX_PREVIEW_SEATS}
          totalAmount={totalAmount}
          remainingSeconds={remainingSeconds}
        />
      </div>
    </section>
  );
}
