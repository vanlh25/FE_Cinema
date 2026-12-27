import { Lock, Minus, Plus } from 'lucide-react';
import { memo, useMemo } from 'react';
import { SEAT_TYPE_LABELS } from '../../../core/types/seat.types';
import { cn } from '../../../core/utils/formatters';
import { seatSpan } from '../../../shared/utils/seatGrid';
import { isGap, seatAt, type LayoutAxis } from '../services/seatLayout';
import type { LayoutSeat } from '../types/seatLayout.types';
import { SEAT_TYPE_CLASS } from './seatTypeStyle';

interface SeatLayoutGridProps {
  seats: readonly LayoutSeat[];
  rows: number;
  columns: number;
  onPaint: (gridRow: number, gridColumn: number) => void;
  onToggleGap: (axis: LayoutAxis, index: number, isRemoving: boolean) => void;
}

// Nút nhỏ ở mép để chèn hoặc bỏ lối đi.
const edgeButton = 'flex h-7 w-full cursor-pointer items-center justify-center rounded text-theater-muted hover:bg-theater-surface hover:text-theater-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

/** Một ô của sơ đồ: ghế hoặc chỗ trống. Kéo chuột qua nhiều ô để tô liên tục. */
const LayoutCell = memo(function LayoutCell({ seat, gridRow, gridColumn, onPaint }: {
  seat: LayoutSeat | undefined;
  gridRow: number;
  gridColumn: number;
  onPaint: (gridRow: number, gridColumn: number) => void;
}) {
  const name = seat ? seat.row + seat.number : '';
  const description = seat
    ? `Ghế ${name}, ${SEAT_TYPE_LABELS[seat.seatType].replace('Ghế', 'ghế')}${seat.isLocked ? ', đang có khách' : ''}`
    : `Ô trống hàng ${gridRow} cột ${gridColumn}`;
  return (
    <button
      type="button"
      aria-label={description}
      title={description}
      // Chuột tô ngay khi nhấn để kéo được; chạm và bàn phím đi qua onClick. Tô lại cùng ô không đổi gì.
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.focus();
        onPaint(gridRow, gridColumn);
      }}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse' && event.buttons === 1) onPaint(gridRow, gridColumn); }}
      onClick={() => onPaint(gridRow, gridColumn)}
      style={{ gridColumn: seat ? `span ${seatSpan(seat.seatType)}` : undefined }}
      className={cn(
        'relative flex h-9 cursor-pointer select-none items-center justify-center rounded-t-lg rounded-b-[4px] border font-mono text-[11px] font-medium font-tabular focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
        seat ? SEAT_TYPE_CLASS[seat.seatType] : 'border-dashed border-theater-border/60 text-transparent hover:border-theater-muted',
        seat?.isLocked && 'cursor-not-allowed opacity-70',
      )}
    >
      {name}
      {seat?.isLocked && <Lock aria-hidden="true" className="absolute right-0.5 top-0.5 h-2.5 w-2.5" strokeWidth={2} />}
    </button>
  );
});

/** Lưới vẽ sơ đồ: mỗi ô bấm được, mép trên và mép trái có nút chừa lối đi. */
export function SeatLayoutGrid({ seats, rows, columns, onPaint, onToggleGap }: SeatLayoutGridProps) {
  // Ô bị nửa phải của ghế đôi che thì không vẽ nút riêng.
  const cells = useMemo(() => Array.from({ length: rows }, (_, rowIndex) => (
    Array.from({ length: columns }, (_, columnIndex) => {
      const seat = seatAt(seats, rowIndex + 1, columnIndex + 1);
      return { gridColumn: columnIndex + 1, seat, isCovered: !!seat && seat.gridColumn !== columnIndex + 1 };
    }).filter((cell) => !cell.isCovered)
  )), [seats, rows, columns]);
  const template = `2rem repeat(${columns}, 2.25rem)`;

  /** Nút ở mép: dãy trống thì bỏ được, dãy có ghế thì chèn thêm lối đi phía trước. */
  function edge(axis: LayoutAxis, index: number) {
    const isRemoving = isGap(seats, axis, index);
    const kind = axis === 'gridRow' ? 'hàng' : 'cột';
    const label = isRemoving ? `Bỏ ${kind} trống ${index}` : `Chèn lối đi trước ${kind} ${index}`;
    return (
      <button key={axis + index} type="button" aria-label={label} title={label} className={edgeButton} onClick={() => onToggleGap(axis, index, isRemoving)}>
        {isRemoving ? <Minus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} /> : <Plus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />}
      </button>
    );
  }

  return (
    <div role="region" tabIndex={0} aria-label="Cuộn sơ đồ đang vẽ" className="overflow-x-auto pb-2 focus-visible:outline-brand">
      <div className="mx-auto w-max space-y-1.5">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: template }}>
          <span />
          {Array.from({ length: columns }, (_, index) => edge('gridColumn', index + 1))}
        </div>
        {cells.map((row, index) => (
          <div key={index} className="grid items-center gap-1.5" style={{ gridTemplateColumns: template }}>
            {edge('gridRow', index + 1)}
            {row.map((cell) => <LayoutCell key={cell.gridColumn} seat={cell.seat} gridRow={index + 1} gridColumn={cell.gridColumn} onPaint={onPaint} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
