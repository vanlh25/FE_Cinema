import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Grid3X3 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import {
  ROOM_STATUS_LABELS,
  ROOM_TYPE_LABELS,
  ROOM_TYPE_PRESETS,
  type AdminRoom,
  type RoomFormValues,
} from '../types/adminCinemas.types';
import { roomFormSchema } from '../types/cinemaSchemas';

// Props cho hộp thoại thêm/sửa phòng chiếu và chọn cấu hình loại phòng.
interface AdminRoomFormModalProps {
  isOpen: boolean;
  editingRoom: AdminRoom | null;
  isSubmitting: boolean;
  submitError: unknown;
  onClose: () => void;
  onSubmit: (values: RoomFormValues) => void;
}

const SELECT_CLASS =
  'h-[42px] w-full rounded-lg border border-surface-border-strong bg-surface-card px-3 text-sm text-surface-text hover:border-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

function toRoomFormValues(room: AdminRoom | null): RoomFormValues {
  if (!room) {
    return { name: '', roomType: 'STANDARD', status: 'ACTIVE' };
  }
  return {
    name: room.name,
    roomType: room.roomType,
    status: room.status,
  };
}

/**
 * Hộp thoại thêm mới hoặc sửa phòng chiếu, hiển thị trước kích thước sơ đồ cố định
 * theo loại phòng và cảnh báo khi đổi loại phòng của phòng đã có sẵn ghế.
 */
export function AdminRoomFormModal({
  isOpen,
  editingRoom,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: AdminRoomFormModalProps) {
  const isEditMode = editingRoom !== null;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: toRoomFormValues(null),
  });

  useEffect(() => {
    if (!isOpen) return;
    reset(toRoomFormValues(editingRoom));
  }, [isOpen, editingRoom, reset]);

  const watchedRoomType = watch('roomType');
  const preset = ROOM_TYPE_PRESETS[watchedRoomType];
  const isChangingRoomType = Boolean(editingRoom && watchedRoomType !== editingRoom.roomType);

  const errorMessage =
    submitError instanceof AppApiError
      ? submitError.message
      : submitError instanceof Error
        ? submitError.message
        : null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" shouldCloseOnBackdrop={!isSubmitting}>
      <Modal.Header
        title={isEditMode ? 'Chỉnh sửa phòng chiếu' : 'Thêm phòng chiếu mới'}
        description="Số hàng, số cột và loại ghế được khởi tạo tự động theo cấu hình chuẩn của loại phòng."
      />

      <Modal.Body>
        <form
          id="admin-room-form"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-surface-danger-text/30 bg-surface-danger-bg px-3.5 py-2.5 text-xs font-medium text-surface-danger-text"
            >
              {errorMessage}
            </div>
          )}

          <Input
            label="Tên phòng chiếu"
            required
            placeholder="Ví dụ: Phòng 01, IMAX Hall…"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-surface-text">
              Loại phòng chiếu
              <select className={SELECT_CLASS} {...register('roomType')}>
                {Object.entries(ROOM_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium text-surface-text">
              Trạng thái phòng
              <select className={SELECT_CLASS} {...register('status')}>
                {Object.entries(ROOM_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Phòng mới bắt đầu từ sơ đồ mẫu, quản lý vẽ lại sau */}
          <div className="rounded-lg border border-app-border bg-app-bg p-3.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-app-text">
              <Grid3X3 className="h-4 w-4 text-brand" strokeWidth={1.75} aria-hidden="true" />
              <span>Sơ đồ ban đầu ({ROOM_TYPE_LABELS[watchedRoomType]})</span>
            </div>
            <p className="mt-1.5 font-mono tabular-nums text-app-secondary">
              {preset.rows} hàng × {preset.columns} cột = {preset.totalSeats} ghế
              {preset.isCouple && ' đôi'}
            </p>
            <p className="mt-1 text-app-secondary">Sau khi tạo, bạn vẽ lại được loại ghế và lối đi ở phần sơ đồ ghế.</p>
          </div>

          {isChangingRoomType && (
            <div className="flex items-start gap-2 rounded-lg border border-surface-warning-text/30 bg-surface-warning-bg px-3.5 py-2.5 text-xs text-surface-warning-text">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <p>
                Đổi loại phòng sẽ xóa và sinh lại toàn bộ sơ đồ ghế. Thao tác này bị chặn nếu phòng đã có suất chiếu hoặc vé phát sinh.
              </p>
            </div>
          )}
        </form>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
          Hủy
        </Button>
        <Button type="submit" form="admin-room-form" isLoading={isSubmitting}>
          {isEditMode ? 'Lưu thay đổi' : 'Tạo phòng'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
