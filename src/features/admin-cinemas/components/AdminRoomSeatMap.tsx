import { Info, RefreshCw, Wrench } from 'lucide-react';
import { useMemo } from 'react';
import { AppApiError } from '../../../core/types/api.types';
import { cn } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import {
  ROOM_TYPE_BADGE,
  ROOM_TYPE_LABELS,
  type AdminRoom,
  type AdminSeat,
} from '../types/adminCinemas.types';

// Props cho khung xem sơ đồ ghế cố định của phòng đang chọn.
interface AdminRoomSeatMapProps {
  room: AdminRoom | null;
  seats: AdminSeat[] | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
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
  onRegenerateClick,
  onSeatClick,
}: AdminRoomSeatMapProps) {
  // Gom danh sách ghế theo từng hàng (A, B, C...) và sắp xếp đúng thứ tự cột tăng dần.
  const rows = useMemo(() => {
    const grouped = new Map<string, AdminSeat[]>();
    for (const seat of seats ?? []) {
      const bucket = grouped.get(seat.row) ?? [];
      bucket.push(seat);
      grouped.set(seat.row, bucket);
    }
    return [...grouped.entries()]
      .sort(([rowA], [rowB]) => rowA.localeCompare(rowB))
      .map(([rowLabel, rowSeats]) => ({
        rowLabel,
        seats: rowSeats.sort((a, b) => a.number - b.number),
      }));
  }, [seats]);

  if (!room) {
    return (
      <EmptyState
        title="Chọn phòng chiếu để xem sơ đồ ghế"
        description="Khi chọn một phòng ở danh sách bên cạnh, bố cục hàng/cột và cấu hình loại ghế sẽ hiển thị tại đây."
      />
    );
  }

  const isCoupleRoom = room.isCouple || room.roomType === 'COUPLE';
  const isVipRoom = room.roomType === 'VIP';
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
            {room.rows} hàng × {room.columns} cột · {seats ? seats.length : room.totalSeats} ghế
            {maintenanceCount > 0 ? ` · ${maintenanceCount} ghế bảo trì` : ''}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onRegenerateClick(room)}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />}
        >
          Sinh lại sơ đồ ghế
        </Button>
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
              {rows.map(({ rowLabel, seats: rowSeats }) => (
                <div key={rowLabel} className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-center font-mono text-xs font-semibold text-theater-muted">
                    {rowLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {rowSeats.map((seat) => {
                      const label = seat.label || `${seat.row}${seat.number}`;
                      const isMaintenance = seat.status === 'MAINTENANCE';
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          onClick={() => onSeatClick(room, seat)}
                          title={
                            isMaintenance
                              ? `${label} — Đang bảo trì (nhấn để mở lại)`
                              : `${label} — Hoạt động (nhấn để chuyển bảo trì)`
                          }
                          aria-label={
                            isMaintenance
                              ? `Ghế ${label} đang bảo trì, nhấn để mở lại`
                              : `Ghế ${label} đang hoạt động, nhấn để bảo trì`
                          }
                          className={cn(
                            'relative flex h-8 cursor-pointer items-center justify-center rounded-t-lg rounded-b-[4px] border font-mono text-[11px] font-medium tabular-nums select-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                            isCoupleRoom ? 'w-16 gap-1' : 'w-8',
                            isMaintenance
                              ? 'border-seat-sold-border bg-seat-sold-fill text-seat-sold-text hover:border-theater-border-strong'
                              : isCoupleRoom
                                ? 'border-seat-couple-border bg-seat-couple-fill text-seat-couple-text hover:bg-seat-couple-hover-fill'
                                : isVipRoom
                                  ? 'border-seat-vip-border bg-seat-vip-fill text-seat-vip-text hover:bg-seat-vip-hover-fill'
                                  : 'border-seat-standard-border bg-seat-standard-fill text-seat-standard-text hover:bg-seat-standard-hover-fill',
                          )}
                        >
                          {isMaintenance ? (
                            <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <span>{label}</span>
                          )}
                          {isVipRoom && !isMaintenance && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-0.5 h-0.5 w-4 rounded-full bg-vip"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chú thích ngắn khớp đúng loại phòng đang xem */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-theater-border pt-4 text-xs text-theater-secondary">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex h-5 rounded-t-md rounded-b-[3px] border',
                  isCoupleRoom
                    ? 'w-9 border-seat-couple-border bg-seat-couple-fill'
                    : isVipRoom
                      ? 'w-5 border-seat-vip-border bg-seat-vip-fill'
                      : 'w-5 border-seat-standard-border bg-seat-standard-fill',
                )}
              />
              {isCoupleRoom ? 'Ghế đôi Sweetbox (rộng 2×)' : isVipRoom ? 'Ghế VIP' : 'Ghế tiêu chuẩn'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-t-md rounded-b-[3px] border border-seat-sold-border bg-seat-sold-fill text-seat-sold-text"
              >
                <Wrench className="h-3 w-3" strokeWidth={1.75} />
              </span>
              Ghế đang bảo trì
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
