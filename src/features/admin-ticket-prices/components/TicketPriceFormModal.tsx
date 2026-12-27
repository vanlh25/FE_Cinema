import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { ROOM_TYPE_LABELS } from '../../admin-cinemas/types/adminCinemas.types';
import {
  DAY_TYPE_META,
  DAY_TYPES_ORDER,
  ROOM_TYPES_ORDER,
  ticketPriceFormSchema,
  type AdminTicketPrice,
  type TicketPriceFormValues,
} from '../types/ticketPrices.types';

// Props cho hộp thoại thêm/sửa 1 cấu hình giá vé đơn lẻ.
interface TicketPriceFormModalProps {
  isOpen: boolean;
  editingPrice: AdminTicketPrice | null;
  isSubmitting: boolean;
  submitErrorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: TicketPriceFormValues) => void;
}

/** Hộp thoại thêm mới hoặc chỉnh sửa một cặp giá vé (Loại phòng × Loại ngày). */
export function TicketPriceFormModal({
  isOpen,
  editingPrice,
  isSubmitting,
  submitErrorMessage,
  onClose,
  onSubmit,
}: TicketPriceFormModalProps) {
  const isEditMode = editingPrice !== null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TicketPriceFormValues>({
    resolver: zodResolver(ticketPriceFormSchema),
    defaultValues: {
      roomType: editingPrice?.roomType ?? 'STANDARD',
      dayType: editingPrice?.dayType ?? 'WEEKDAY',
      price: editingPrice ? String(editingPrice.price) : '75000',
    },
  });

  // Đồng bộ giá trị biểu mẫu khi mở hộp thoại.
  useEffect(() => {
    if (!isOpen) return;
    reset({
      roomType: editingPrice?.roomType ?? 'STANDARD',
      dayType: editingPrice?.dayType ?? 'WEEKDAY',
      price: editingPrice ? String(editingPrice.price) : '75000',
    });
  }, [isOpen, editingPrice, reset]);

  const selectClassName =
    'h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <Modal.Header
        title={isEditMode ? 'Chỉnh sửa cấu hình giá vé' : 'Thêm cấu hình giá vé'}
        description="Mỗi cặp Loại phòng và Loại ngày chỉ có duy nhất một mức giá áp dụng."
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Modal.Body className="space-y-4">
          {submitErrorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{submitErrorMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="price-room-type-select"
              className="mb-1.5 block text-sm font-medium text-app-text"
            >
              Loại phòng chiếu
            </label>
            <select
              id="price-room-type-select"
              {...register('roomType')}
              className={selectClassName}
            >
              {ROOM_TYPES_ORDER.map((roomType) => (
                <option key={roomType} value={roomType}>
                  {ROOM_TYPE_LABELS[roomType]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="price-day-type-select"
              className="mb-1.5 block text-sm font-medium text-app-text"
            >
              Loại ngày áp dụng
            </label>
            <select
              id="price-day-type-select"
              {...register('dayType')}
              className={selectClassName}
            >
              {DAY_TYPES_ORDER.map((dayType) => (
                <option key={dayType} value={dayType}>
                  {DAY_TYPE_META[dayType].label} ({DAY_TYPE_META[dayType].shortNote})
                </option>
              ))}
            </select>
          </div>

          <Input
            type="number"
            min={0}
            step={1000}
            label="Giá vé (VND)"
            placeholder="Ví dụ: 85000"
            error={errors.price?.message}
            {...register('price')}
          />
        </Modal.Body>

        <Modal.Footer>
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditMode ? 'Lưu thay đổi' : 'Thêm mức giá'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
