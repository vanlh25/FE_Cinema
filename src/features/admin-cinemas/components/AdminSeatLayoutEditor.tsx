import { Eraser } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { SEAT_TYPE_LABELS, type SeatType } from '../../../core/types/seat.types';
import { cn } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { useSeatLayout } from '../hooks/useSeatLayout';
import {
  insertGap, layoutSize, MAX_LAYOUT_COLUMNS, MAX_LAYOUT_ROWS, paintCell, removeGap, type LayoutAxis,
} from '../services/seatLayout';
import type { AdminRoom } from '../types/adminCinemas.types';
import { SeatLayoutGrid } from './SeatLayoutGrid';
import { SEAT_TYPE_CLASS } from './seatTypeStyle';

interface AdminSeatLayoutEditorProps {
  room: AdminRoom;
  onSaved: () => void;
  onClose: () => void;
}

// Công cụ đang cầm: một loại ghế, hoặc 'ERASE' để bỏ ghế thành chỗ trống.
type Tool = SeatType | 'ERASE';

/** Màn vẽ sơ đồ ghế: chọn loại ghế rồi bấm hoặc kéo qua các ô. */
export function AdminSeatLayoutEditor({ room, onSaved, onClose }: AdminSeatLayoutEditorProps) {
  const { layout, seats, isDirty, change, reset, save } = useSeatLayout(room.id, onSaved);
  const [pickedTool, setPickedTool] = useState<Tool | null>(null);
  // Kích thước khung vẽ, có thể lớn hơn phần đang có ghế.
  const [size, setSize] = useState({ rows: 0, columns: 0 });
  const used = layoutSize(seats);
  const rows = Math.max(size.rows, used.rows);
  const columns = Math.max(size.columns, used.columns);
  const allowed = layout.data?.allowedSeatTypes ?? [];
  const tool = pickedTool ?? allowed[0] ?? 'STANDARD';

  // Ref giữ bản mới nhất để callback ổn định, các ô không đổi không phải vẽ lại khi kéo.
  const latest = useRef({ seats, tool, columns });
  latest.current = { seats, tool, columns };
  const paint = useCallback((gridRow: number, gridColumn: number) => {
    const current = latest.current;
    const next = paintCell(current.seats, gridRow, gridColumn, current.tool === 'ERASE' ? null : current.tool, current.columns);
    // Cập nhật ngay để lần kéo kế tiếp trong cùng khung hình không dùng dữ liệu cũ.
    if (next !== current.seats) {
      latest.current = { ...current, seats: next };
      change(next);
    }
  }, [change]);

  function toggleGap(axis: LayoutAxis, index: number, isRemoving: boolean) {
    const next = isRemoving ? removeGap(seats, axis, index) : insertGap(seats, axis, index);
    if (next !== seats) change(next);
    // Bỏ một dãy trống ở mép thì khung cũng thu lại một.
    if (isRemoving) {
      const key = axis === 'gridRow' ? 'rows' : 'columns';
      setSize({ rows, columns, [key]: (axis === 'gridRow' ? rows : columns) - 1 });
    }
  }

  if (layout.isPending) return <SkeletonBlock className="h-96 w-full rounded-xl" />;
  if (layout.isError) return <ErrorState title="Không thể tải sơ đồ ghế" message={layout.error.message} onRetry={() => void layout.refetch()} />;

  const isTooLarge = used.rows > MAX_LAYOUT_ROWS || used.columns > MAX_LAYOUT_COLUMNS;
  const lockedCount = seats.filter((seat) => seat.isLocked).length;
  const counts = allowed.map((seatType) => `${seats.filter((seat) => seat.seatType === seatType).length} ${SEAT_TYPE_LABELS[seatType].replace('Ghế', 'ghế')}`);

  return (
    <section aria-labelledby="layout-editor-heading" className="min-w-0 space-y-4 rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card">
      <div>
        <h2 id="layout-editor-heading" className="text-base font-bold text-app-text">Vẽ sơ đồ — {room.name}</h2>
        <p aria-live="polite" className="mt-1 text-xs text-app-secondary">{seats.length} ghế: {counts.join(', ')}</p>
      </div>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        {/* Chọn thứ sẽ đặt vào ô */}
        <div role="radiogroup" aria-label="Công cụ vẽ" className="flex flex-wrap gap-2">
          {[...allowed, 'ERASE' as const].map((item) => (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={tool === item}
              onClick={() => setPickedTool(item)}
              className={cn(
                'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                tool === item ? 'border-brand bg-brand-soft-light text-brand-text-light' : 'border-app-border-strong bg-app-surface text-app-text hover:bg-app-subtle',
              )}
            >
              {item === 'ERASE'
                ? <Eraser aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                : <span aria-hidden="true" className={cn('relative inline-flex h-5 justify-center rounded-t-md rounded-b-[3px] border', item === 'COUPLE' ? 'w-9' : 'w-5', SEAT_TYPE_CLASS[item])} />}
              {item === 'ERASE' ? 'Bỏ ghế' : SEAT_TYPE_LABELS[item]}
            </button>
          ))}
        </div>
        {/* Khung vẽ chỉ nới ra, không cắt mất ghế đang có */}
        <div className="flex gap-3">
          {([['rows', 'Số hàng', rows, used.rows, MAX_LAYOUT_ROWS], ['columns', 'Số cột', columns, used.columns, MAX_LAYOUT_COLUMNS]] as const).map(([key, label, value, min, max]) => (
            <label key={key} className="flex flex-col gap-1 text-xs font-medium text-app-secondary">
              {label}
              <input
                type="number"
                min={min}
                max={max}
                value={value}
                onChange={(event) => setSize({ rows, columns, [key]: Math.min(Math.max(Number(event.target.value) || min, min), max) })}
                className="h-11 w-20 rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-brand"
              />
            </label>
          ))}
        </div>
      </div>

      <ul className="list-disc space-y-1 pl-5 text-xs text-app-secondary">
        <li>Bấm hoặc kéo chuột qua các ô để đặt ghế. Ô trống là lối đi.</li>
        <li>Nút cộng ở mép trên và mép trái chèn một lối đi, các ghế phía sau tự dời ra.</li>
        {lockedCount > 0 && <li>{lockedCount} ghế có ổ khóa đang có khách ở suất sắp chiếu: dời chỗ được, không gỡ và không đổi loại được.</li>}
        <li>Ghế từng bán vé giữ nguyên tên. Ghế mới nhận số chưa dùng trong hàng.</li>
      </ul>

      <div data-surface="theater" className="min-w-0 rounded-xl border border-theater-border bg-theater-bg p-4 text-theater-text">
        <p className="mx-auto mb-4 max-w-md border-t-2 border-theater-muted pt-2 text-center text-[11px] font-medium uppercase tracking-wider text-theater-secondary">Màn hình chiếu</p>
        <SeatLayoutGrid seats={seats} rows={rows} columns={columns} onPaint={paint} onToggleGap={toggleGap} />
      </div>

      {isTooLarge && <p role="alert" className="text-sm text-surface-danger-text">Sơ đồ tối đa {MAX_LAYOUT_ROWS} hàng và {MAX_LAYOUT_COLUMNS} cột. Hãy bỏ bớt lối đi.</p>}
      {save.isError && <p role="alert" className="rounded-lg bg-surface-danger-bg px-3 py-2 text-sm text-surface-danger-text">{save.error.message}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" disabled={save.isPending} onClick={onClose}>Đóng</Button>
        <Button variant="outline" disabled={!isDirty || save.isPending} onClick={() => { reset(); setSize({ rows: 0, columns: 0 }); }}>Bỏ thay đổi</Button>
        <Button isLoading={save.isPending} disabled={!isDirty || seats.length === 0 || isTooLarge} onClick={() => save.mutate(seats)}>Lưu sơ đồ</Button>
      </div>
    </section>
  );
}
