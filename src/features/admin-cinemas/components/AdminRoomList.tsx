import { Grid3X3, Pencil, Trash2 } from 'lucide-react';
import { AppApiError } from '../../../core/types/api.types';
import { cn } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import {
  FACILITY_STATUS_BADGE,
  ROOM_STATUS_LABELS,
  ROOM_TYPE_BADGE,
  ROOM_TYPE_LABELS,
  type AdminRoom,
} from '../types/adminCinemas.types';

// Props cho cột danh sách phòng chiếu bên trái.
interface AdminRoomListProps {
  rooms: AdminRoom[] | undefined;
  selectedRoomId: number | null;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  onSelectRoom: (roomId: number) => void;
  onCreateClick: () => void;
  onEditClick: (room: AdminRoom) => void;
  onDeleteClick: (room: AdminRoom) => void;
}

/**
 * Danh sách phòng chiếu của rạp cho phép chọn nhanh để xem sơ đồ ghế, chỉnh sửa hoặc xóa.
 */
export function AdminRoomList({
  rooms,
  selectedRoomId,
  isPending,
  isError,
  error,
  onRetry,
  onSelectRoom,
  onCreateClick,
  onEditClick,
  onDeleteClick,
}: AdminRoomListProps) {
  if (isPending) {
    return (
      <div aria-label="Đang tải danh sách phòng chiếu" className="space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <SkeletonBlock key={index} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách phòng chiếu"
        message={
          error instanceof AppApiError
            ? error.message
            : 'Vui lòng kiểm tra kết nối máy chủ và thử lại.'
        }
        onRetry={onRetry}
      />
    );
  }

  if (!rooms || rooms.length === 0) {
    return (
      <EmptyState
        title="Rạp chưa có phòng chiếu nào"
        description="Tạo phòng chiếu mới để hệ thống tự động sinh sơ đồ ghế theo cấu hình loại phòng."
        action={
          <Button variant="primary" size="sm" onClick={onCreateClick}>
            Thêm phòng đầu tiên
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-2.5">
      <p className="text-xs font-medium text-app-muted">
        Danh sách phòng ({rooms.length}) · Chọn một phòng để xem sơ đồ ghế
      </p>

      <ul className="space-y-2.5">
        {rooms.map((room) => {
          const isSelected = room.id === selectedRoomId;
          return (
            <li
              key={room.id}
              className={cn(
                'rounded-xl border bg-app-surface p-4 shadow-app-card transition-colors duration-150',
                isSelected ? 'border-brand ring-1 ring-brand/25' : 'border-app-border',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectRoom(room.id)}
                  className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-sm"
                >
                  <p className="truncate text-sm font-bold text-app-text">
                    {room.name}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge variant={ROOM_TYPE_BADGE[room.roomType]} size="sm">
                      {ROOM_TYPE_LABELS[room.roomType]}
                    </Badge>
                    <Badge variant={FACILITY_STATUS_BADGE[room.status]} size="sm">
                      {ROOM_STATUS_LABELS[room.status]}
                    </Badge>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 font-mono text-xs tabular-nums text-app-secondary">
                    <Grid3X3 className="h-3.5 w-3.5 shrink-0 text-app-muted" strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {room.rows} hàng × {room.columns} cột · {room.totalSeats} ghế
                      {room.isCouple ? ' (ghế đôi)' : ''}
                    </span>
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Sửa phòng ${room.name}`}
                    onClick={() => onEditClick(room)}
                    className="h-8 w-8 px-0"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Xóa phòng ${room.name}`}
                    onClick={() => onDeleteClick(room)}
                    className="h-8 w-8 px-0 text-surface-danger-text hover:bg-surface-danger-bg hover:text-surface-danger-text"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
