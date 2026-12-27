import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { MAX_BULK_TIME_SLOTS } from '../types/adminShowtimes.types';
import { TIME_SLOT_REGEX } from '../types/showtimeSchemas';

// Các khung giờ chiếu phổ biến để quản trị viên thêm nhanh.
const PRESET_TIME_SLOTS = ['09:30', '13:00', '16:30', '19:30', '21:45'] as const;

// Props cho bộ nhập nhiều khung giờ HH:mm trong modal tạo suất hàng loạt (P6.06).
interface BulkTimeSlotsFieldProps {
  // Danh sách khung giờ đã chọn hiện tại.
  timeSlots: string[];
  // Lỗi validation từ Zod schema (nếu danh sách trống hoặc quá giới hạn).
  schemaError?: string;
  // Hàm cập nhật danh sách khung giờ lên React Hook Form.
  onChange: (nextSlots: string[]) => void;
}

/**
 * Bộ chọn và quản lý danh sách khung giờ HH:mm không trùng lặp (1..20 khung/ngày).
 */
export function BulkTimeSlotsField({
  timeSlots,
  schemaError,
  onChange,
}: BulkTimeSlotsFieldProps) {
  // Giá trị ô nhập giờ trước khi bấm thêm.
  const [slotInput, setSlotInput] = useState('21:00');
  // Lỗi tức thì khi nhập sai định dạng, trùng khung giờ hoặc vượt giới hạn 20 khung.
  const [slotError, setSlotError] = useState<string | null>(null);

  // Kiểm tra và thêm một khung giờ mới vào danh sách đã sắp xếp.
  const handleAddSlot = (rawSlot: string) => {
    const normalized = rawSlot.trim();
    if (!TIME_SLOT_REGEX.test(normalized)) {
      setSlotError('Khung giờ phải đúng định dạng HH:mm (ví dụ 09:30, 20:00).');
      return;
    }
    if (timeSlots.includes(normalized)) {
      setSlotError(`Khung giờ ${normalized} đã có trong danh sách.`);
      return;
    }
    if (timeSlots.length >= MAX_BULK_TIME_SLOTS) {
      setSlotError(`Chỉ được thêm tối đa ${MAX_BULK_TIME_SLOTS} khung giờ mỗi ngày.`);
      return;
    }
    onChange([...timeSlots, normalized].sort());
    setSlotError(null);
  };

  // Xóa một khung giờ khỏi danh sách.
  const handleRemoveSlot = (slotToRemove: string) => {
    onChange(timeSlots.filter((slot) => slot !== slotToRemove));
    setSlotError(null);
  };

  return (
    <div className="space-y-2 rounded-lg border border-app-border p-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[140px] flex-1">
          <Input
            type="time"
            label={`Khung giờ mỗi ngày (${timeSlots.length}/${MAX_BULK_TIME_SLOTS})`}
            value={slotInput}
            onChange={(event) => {
              setSlotInput(event.currentTarget.value);
              setSlotError(null);
            }}
          />
        </div>
        <Button
          type="button"
          variant="secondary"
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
          onClick={() => handleAddSlot(slotInput)}
        >
          Thêm khung giờ
        </Button>
      </div>

      {/* Các nút thêm nhanh khung giờ phổ biến */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-app-muted">Thêm nhanh:</span>
        {PRESET_TIME_SLOTS.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={timeSlots.includes(preset)}
            onClick={() => handleAddSlot(preset)}
            className="cursor-pointer rounded-md border border-app-border-strong bg-app-subtle px-2 py-0.5 font-mono text-app-secondary transition-colors duration-150 hover:bg-app-surface hover:text-app-text disabled:cursor-not-allowed disabled:opacity-45"
          >
            +{preset}
          </button>
        ))}
      </div>

      {/* Danh sách chip khung giờ đã chọn */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {timeSlots.map((slot) => (
          <span
            key={slot}
            className="inline-flex items-center gap-1 rounded-md border border-app-border-strong bg-app-subtle px-2.5 py-1 font-mono text-xs font-medium text-app-text font-tabular"
          >
            {slot}
            <button
              type="button"
              aria-label={`Xóa khung giờ ${slot}`}
              onClick={() => handleRemoveSlot(slot)}
              className="cursor-pointer rounded text-app-muted hover:text-surface-danger-text"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </span>
        ))}
      </div>

      {(slotError || schemaError) && (
        <p role="alert" className="text-xs font-medium text-surface-danger-text">
          {slotError ?? schemaError}
        </p>
      )}
    </div>
  );
}
