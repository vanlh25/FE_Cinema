import { AlertCircle, Pencil, Save, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import {
  ROOM_TYPE_BADGE,
  ROOM_TYPE_LABELS,
  type RoomType,
} from '../../admin-cinemas/types/adminCinemas.types';
import {
  DAY_TYPE_META,
  DAY_TYPES_ORDER,
  ROOM_TYPES_ORDER,
  type AdminTicketPrice,
  type TicketDayType,
  type TicketPricePayload,
} from '../types/ticketPrices.types';

// Props cho bảng ma trận giá vé kèm chế độ lưu hàng loạt (POST /tickets/prices/bulk).
interface TicketPriceMatrixCardProps {
  // Danh sách cấu hình giá vé hiện có từ server.
  prices: AdminTicketPrice[];
  // Cờ đang gửi yêu cầu lưu hàng loạt.
  isSavingBulk: boolean;
  // Thông báo lỗi khi lưu hàng loạt thất bại.
  bulkErrorMessage: string | null;
  // Hàm gọi POST /tickets/prices/bulk với các ô đã nhập hợp lệ.
  onBulkSave: (items: TicketPricePayload[]) => void;
  // Hàm mở modal chỉnh sửa 1 cấu hình giá.
  onEditItem: (item: AdminTicketPrice) => void;
  // Hàm mở modal xác nhận xóa 1 cấu hình giá.
  onDeleteItem: (item: AdminTicketPrice) => void;
}

/** Tạo khóa tra cứu duy nhất cho cặp (loại phòng, loại ngày). */
function toCellKey(roomType: RoomType, dayType: TicketDayType): string {
  return `${roomType}__${dayType}`;
}

/**
 * Ma trận giá vé theo cặp Loại phòng × Loại ngày (VND),
 * hỗ trợ chỉnh trực tiếp và lưu đồng loạt qua POST /tickets/prices/bulk.
 */
export function TicketPriceMatrixCard({
  prices,
  isSavingBulk,
  bulkErrorMessage,
  onBulkSave,
  onEditItem,
  onDeleteItem,
}: TicketPriceMatrixCardProps) {
  // Ánh xạ nhanh bản ghi giá vé hiện có theo cặp (roomType, dayType).
  const priceMap = useMemo(() => {
    const map = new Map<string, AdminTicketPrice>();
    for (const item of prices) {
      map.set(toCellKey(item.roomType, item.dayType), item);
    }
    return map;
  }, [prices]);

  // Giá trị nhập nháp cho từng ô trong ma trận lưu nhanh.
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  // Lỗi kiểm tra giá trị nhập trước khi gửi lưu hàng loạt.
  const [validationError, setValidationError] = useState<string | null>(null);

  // Đồng bộ dữ liệu nháp mỗi khi bảng giá từ server thay đổi.
  useEffect(() => {
    const nextDraft: Record<string, string> = {};
    for (const roomType of ROOM_TYPES_ORDER) {
      for (const dayType of DAY_TYPES_ORDER) {
        const key = toCellKey(roomType, dayType);
        const existing = priceMap.get(key);
        nextDraft[key] = existing ? String(existing.price) : '';
      }
    }
    setDraftValues(nextDraft);
    setValidationError(null);
  }, [priceMap]);

  // Kiểm tra dữ liệu các ô đã nhập và gửi lên POST /tickets/prices/bulk.
  const handleSaveAll = () => {
    const itemsToSave: TicketPricePayload[] = [];
    for (const roomType of ROOM_TYPES_ORDER) {
      for (const dayType of DAY_TYPES_ORDER) {
        const key = toCellKey(roomType, dayType);
        const raw = (draftValues[key] ?? '').trim();
        if (!raw) continue;
        if (!/^\d+$/.test(raw) || Number(raw) > 10_000_000) {
          setValidationError(
            `Giá vé cho ${ROOM_TYPE_LABELS[roomType]} (${DAY_TYPE_META[dayType].label}) phải là số nguyên không âm (VND).`,
          );
          return;
        }
        itemsToSave.push({ roomType, dayType, price: Number(raw) });
      }
    }
    if (itemsToSave.length === 0) {
      setValidationError('Vui lòng nhập ít nhất 1 mức giá vé trước khi lưu hàng loạt.');
      return;
    }
    setValidationError(null);
    onBulkSave(itemsToSave);
  };

  return (
    <section
      aria-label="Ma trận bảng giá vé theo loại phòng và loại ngày"
      className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface"
    >
      {/* Tiêu đề khối và nút Lưu bảng giá hàng loạt */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-4 py-3.5">
        <div>
          <h2 className="text-base font-semibold text-app-text">
            Ma trận giá vé (đơn vị: VND)
          </h2>
          <p className="text-xs text-app-secondary">
            Chỉnh nhanh đơn giá theo loại phòng và ngày thường/cuối tuần rồi lưu đồng loạt.
          </p>
        </div>
        <Button
          type="button"
          isLoading={isSavingBulk}
          leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
          onClick={handleSaveAll}
        >
          Lưu bảng giá hàng loạt
        </Button>
      </div>

      {/* Thông báo lỗi validation cục bộ hoặc lỗi từ API */}
      {(validationError || bulkErrorMessage) && (
        <div
          role="alert"
          className="mx-4 mt-3 flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2 text-sm text-surface-danger-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{validationError ?? bulkErrorMessage}</span>
        </div>
      )}

      {/* Bảng ma trận cuộn ngang an toàn trên màn hình hẹp */}
      <div className="overflow-x-auto p-4">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Loại phòng chiếu</th>
              {DAY_TYPES_ORDER.map((dayType) => (
                <th key={dayType} className="px-4 py-3">
                  <span>{DAY_TYPE_META[dayType].label}</span>
                  <span className="ml-1.5 font-normal text-app-muted">
                    ({DAY_TYPE_META[dayType].shortNote})
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {ROOM_TYPES_ORDER.map((roomType) => (
              <tr key={roomType}>
                <td className="px-4 py-3.5 align-top">
                  <Badge variant={ROOM_TYPE_BADGE[roomType]}>
                    {ROOM_TYPE_LABELS[roomType]}
                  </Badge>
                </td>
                {DAY_TYPES_ORDER.map((dayType) => {
                  const key = toCellKey(roomType, dayType);
                  const existing = priceMap.get(key);
                  const draft = draftValues[key] ?? '';
                  return (
                    <td key={dayType} className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            aria-label={`Giá ${ROOM_TYPE_LABELS[roomType]} - ${DAY_TYPE_META[dayType].label}`}
                            placeholder="Chưa cấu hình"
                            value={draft}
                            onChange={(event) => {
                              const value = event.currentTarget.value;
                              setDraftValues((prev) => ({ ...prev, [key]: value }));
                              setValidationError(null);
                            }}
                            className="h-9 w-full rounded-lg border border-app-border-strong bg-app-surface pl-3 pr-12 font-mono text-sm text-app-text font-tabular focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-app-muted">
                            VND
                          </span>
                        </div>
                        {existing && (
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Sửa giá ${ROOM_TYPE_LABELS[roomType]} ${DAY_TYPE_META[dayType].label}`}
                              onClick={() => onEditItem(existing)}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-app-border text-app-secondary hover:bg-app-subtle hover:text-app-text"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Xóa giá ${ROOM_TYPE_LABELS[roomType]} ${DAY_TYPE_META[dayType].label}`}
                              onClick={() => onDeleteItem(existing)}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-app-border text-surface-danger-text hover:bg-surface-danger-bg"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-xs text-app-muted font-tabular">
                        {existing
                          ? `Đang áp dụng: ${formatCurrencyVnd(existing.price)}`
                          : 'Đang dùng giá mặc định 75.000 ₫'}
                      </p>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
