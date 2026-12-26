import { Info, PencilRuler, RefreshCw, X } from 'lucide-react';
import { useMemo } from 'react';
import { SEAT_TYPE_LABELS, type SeatType } from '../../../core/types/seat.types';
import { AppApiError } from '../../../core/types/api.types';
import { cn } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { buildSeatGrid, seatGridColumn } from '../../../shared/utils/seatGrid';
import {
  ROOM_TYPE_BADGE,
  ROOM_TYPE_LABELS,
  type AdminRoom,
  type AdminSeat,
} from '../types/adminCinemas.types';
import { SEAT_TYPE_CLASS } from './seatTypeStyle';

// Thứ tự chú thích loại ghế.
const SEAT_TYPES: readonly SeatType[] = ['STANDARD', 'VIP', 'COUPLE'];

// Props cho khung xem sơ đồ ghế của phòng đang chọn.
interface AdminRoomSeatMapProps {
  room: AdminRoom | null;
  seats: AdminSeat[] | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  onEditLayout: () => void;
  onRegenerateClick: (room: AdminRoom) => void;
  onSeatClick: (room: AdminRoom, seat: AdminSeat) => void;
}

/**
 * Sơ đồ ghế của phòng chiếu hiển thị trên bề mặt tối Midnight Slate (DESIGN_SYSTEM.md mục 3),
 * phân biệt rõ ghế Thường, ghế VIP (vạch vàng), ghế Đôi (tím rộng 2x) và ghế bảo trì.
 */
export function AdminRoomSeatMap({
  room,
  seats,
  isPending,
  isError,
  error,
  onRetry,
  onEditLayout,
  onRegenerateClick,
  onSeatClick,
}: AdminRoomSeatMapProps) {
  // Xếp ghế theo đúng ô đã vẽ, cột trống là lối đi.
  const { rows, template } = useMemo(
    () => buildSeatGrid(seats ?? [], { seat: '2.25rem', aisle: '1.25rem' }),
    [seats],
  );

  if (!room) {
    return (
      <EmptyState
        title="Chọn phòng chiếu để xem sơ đồ ghế"
        description="Khi chọn một phòng ở danh sách bên cạnh, bố cục hàng/cột và cấu hình loại ghế sẽ hiển thị tại đây."
      />
    );
  }

  // Chú thích chỉ liệt kê loại ghế có thật trong phòng.
  const seatTypes = SEAT_TYPES.filter((seatType) => (seats ?? []).some((seat) => seat.seatType === seatType));
  const maintenanceCount = (seats ?? []).filter((seat) => seat.status === 'MAINTENANCE').length;

  return (
    <section
      aria-labelledby="room-seatmap-heading"
      className="min-w-0 rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card"
    >
      <div className="flex flex-col gap-3 border-b border-app-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="room-seatmap-heading" className="text-base font-bold text-app-text">
              Sơ đồ ghế — {room.name}
            </h2>
            <Badge variant={ROOM_TYPE_BADGE[room.roomType]} size="sm">
              {ROOM_TYPE_LABELS[room.roomType]}
            </Badge>
          </div>
          <p className="mt-1 font-mono text-xs tabular-nums text-app-secondary">
            {seats ? seats.length : room.totalSeats} ghế
            {maintenanceCount > 0 ? ` · ${maintenanceCount} ghế bảo trì` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={onEditLayout}
            leftIcon={<PencilRuler className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Vẽ sơ đồ
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRegenerateClick(room)}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Sinh lại sơ đồ ghế
          </Button>
        </div>
      </div>

      {/* Hướng dẫn thao tác bảo trì trực tiếp từng ghế trên sơ đồ */}
      <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-app-border bg-app-bg px-3.5 py-2.5 text-xs text-app-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-surface-info-text" strokeWidth={1.75} aria-hidden="true" />
        <p className="leading-relaxed">
          Nhấn trực tiếp vào từng ghế bên dưới để chuyển trạng thái <strong>Bảo trì</strong> hoặc{' '}
          <strong>Mở lại</strong>. Hệ thống tự động chặn khóa bảo trì nếu ghế đã có vé bán hoặc đang
          được giữ ở suất chiếu sắp tới.
        </p>
      </div>

      {isPending ? (
        <div aria-label="Đang tải sơ đồ ghế" className="mt-4">
          <SkeletonBlock className="h-72 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <div className="mt-4">
          <ErrorState
            title="Không thể tải sơ đồ ghế"
            message={
              error instanceof AppApiError
                ? error.message
                : 'Vui lòng thử tải lại sơ đồ ghế của phòng.'
            }
            onRetry={onRetry}
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Phòng này chưa có ghế nào"
            description="Bấm Sinh lại sơ đồ ghế để khởi tạo đầy đủ ghế theo cấu hình loại phòng."
            action={
              <Button variant="primary" size="sm" onClick={() => onRegenerateClick(room)}>
                Sinh sơ đồ ghế
              </Button>
            }
          />
        </div>
      ) : (
        /* Khung phòng chiếu Midnight Slate (DESIGN_SYSTEM.md mục 1 & 3) */
        <div
          data-surface="theater"
          className="mt-4 min-w-0 rounded-xl border border-theater-border bg-theater-bg p-4 text-theater-text sm:p-6"
        >
          {/* Thanh mô phỏng màn hình chiếu */}
          <div className="mx-auto mb-6 max-w-md text-center">
            <div className="h-1.5 w-full rounded-full bg-theater-border-strong" />
            <p className="mt-2 text-[11px] font-medium uppercase tracking-wider text-theater-muted">
              Màn hình chiếu
            </p>
          </div>

          {/* Vùng lưới ghế có thanh cuộn ngang riêng để không làm tràn màn 390px */}
          <div className="min-w-0 overflow-x-auto pb-2">
            <div className="mx-auto flex w-max flex-col gap-2">
              {rows.map((row) => (
                <div key={row.gridRow} className="flex min-h-5 items-center gap-2">
                  <span className="w-5 shrink-0 text-center font-mono text-xs font-semibold text-theater-muted">
                    {row.seats[0]?.row}
                  </span>
                  <div className="grid gap-1.5" style={{ gridTemplateColumns: template }}>
                    {row.seats.map((seat) => {
                      const label = seat.label || `${seat.row}${seat.number}`;
                      const isMaintenance = seat.status === 'MAINTENANCE';
                      const description = isMaintenance
                        ? `Ghế ${label} đang bảo trì, nhấn để mở lại`
                        : `Ghế ${label} đang hoạt động, nhấn để bảo trì`;
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          onClick={() => onSeatClick(room, seat)}
                          title={description}
                          aria-label={description}
                          style={{ gridColumn: seatGridColumn(seat) }}
                          className={cn(
                            'relative flex h-8 cursor-pointer items-center justify-center rounded-t-lg rounded-b-[4px] border font-mono text-[11px] font-medium tabular-nums select-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                            isMaintenance
                              ? 'border-[var(--seat-maintenance-border)] bg-[var(--seat-maintenance-fill)] text-[var(--seat-maintenance-text)] hover:opacity-90'
                              : SEAT_TYPE_CLASS[seat.seatType],
                          )}
                        >
                          {isMaintenance ? <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" /> : label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chú thích ngắn khớp các loại ghế trong phòng */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-theater-border pt-4 text-xs text-theater-secondary">
            {seatTypes.map((seatType) => (
              <span key={seatType} className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn('relative inline-flex h-5 justify-center rounded-t-md rounded-b-[3px] border', seatType === 'COUPLE' ? 'w-9' : 'w-5', SEAT_TYPE_CLASS[seatType])}
                />
                {SEAT_TYPE_LABELS[seatType]}
              </span>
            ))}
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-t-md rounded-b-[3px] border border-[var(--seat-maintenance-border)] bg-[var(--seat-maintenance-fill)] text-[var(--seat-maintenance-text)]"
              >
                <X className="h-3 w-3" strokeWidth={2} />
              </span>
              Ghế đang bảo trì
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
