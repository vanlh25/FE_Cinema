import { CalendarClock } from 'lucide-react';
import { cn } from '../../../core/utils/formatters';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { formatDateOnly } from '../../../shared/utils/publicSchedule';
import {
  buildVietnamIsoDateTime,
  extractVietnamTime,
} from '../services/adminShowtimesService';
import type { AdminShowtimeRecord } from '../types/adminShowtimes.types';

const MINUTE_MS = 60_000;
const DAY_MINUTES = 24 * 60;
const DEFAULT_RANGE_START = 6 * 60;
const DEFAULT_RANGE_END = 24 * 60;
const SUGGEST_EARLIEST_MIN = 8 * 60;
const SUGGEST_LATEST_START_MIN = 23 * 60 + 30;
const MAX_SUGGESTED_SLOTS = 4;

export interface ProposedShowtimeRange {
  startMs: number;
  endMs: number;
  startLabel: string;
  endLabel: string;
}

interface OccupiedBlock {
  showtime: AdminShowtimeRecord;
  startMs: number;
  endMs: number;
  startMin: number;
  endMin: number;
  startLabel: string;
  endLabel: string;
  isConflicting: boolean;
}

interface RoomScheduleTimelineProps {
  date: string;
  roomName?: string;
  showtimes: AdminShowtimeRecord[];
  isLoading: boolean;
  isError: boolean;
  proposed: ProposedShowtimeRange | null;
  totalDurationMinutes: number | null;
  onSelectTime: (hhmm: string) => void;
}

/** Tính mốc phút tương đối so với 00:00 giờ Việt Nam của ngày đang chọn. */
function toDayMinutes(timestampMs: number, dayStartMs: number): number {
  return Math.round((timestampMs - dayStartMs) / MINUTE_MS);
}

/** Định dạng số phút trong ngày (0–1439) thành chuỗi HH:mm cho input type="time". */
function formatMinutesToHHmm(minutes: number): string {
  const clamped = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Tìm tối đa 4 mốc giờ trống gợi ý trong ngày phù hợp thời lượng phim + đệm. */
function computeSuggestedFreeSlots(
  blocks: readonly OccupiedBlock[],
  totalDurationMinutes: number | null,
): string[] {
  if (!totalDurationMinutes || totalDurationMinutes <= 0) return [];
  const sorted = [...blocks].sort((a, b) => a.startMin - b.startMin);
  const suggestions: string[] = [];
  let cursor = SUGGEST_EARLIEST_MIN;

  const tryAddFromGap = (gapStart: number, gapEnd: number) => {
    if (suggestions.length >= MAX_SUGGESTED_SLOTS) return;
    if (gapStart > SUGGEST_LATEST_START_MIN) return;
    if (gapEnd - gapStart < totalDurationMinutes) return;

    // Làm tròn lên bội 5 phút cho đẹp nếu vẫn vừa khoảng trống; nếu không thì lấy đúng phút trống.
    const rounded = Math.ceil(gapStart / 5) * 5;
    const candidate =
      rounded <= SUGGEST_LATEST_START_MIN && gapEnd - rounded >= totalDurationMinutes
        ? rounded
        : gapStart;
    if (candidate <= SUGGEST_LATEST_START_MIN) {
      const formatted = formatMinutesToHHmm(candidate);
      if (!suggestions.includes(formatted)) suggestions.push(formatted);
    }
  };

  for (const block of sorted) {
    if (block.startMin > cursor) {
      tryAddFromGap(cursor, block.startMin);
    }
    cursor = Math.max(cursor, block.endMin);
  }
  // Khoảng trống cuối ngày sau suất chiếu cuối cùng (cho phép kết thúc sang đầu ngày hôm sau).
  tryAddFromGap(cursor, DAY_MINUTES + 4 * 60);

  return suggestions;
}

/**
 * Thanh timeline trực quan hiển thị toàn bộ khung giờ đã bị chiếm trong một phòng chiếu theo ngày,
 * kèm cảnh báo trùng lịch tức thì và gợi ý khung giờ trống.
 */
export function RoomScheduleTimeline({
  date,
  roomName,
  showtimes,
  isLoading,
  isError,
  proposed,
  totalDurationMinutes,
  onSelectTime,
}: RoomScheduleTimelineProps) {
  const dayStartMs = Date.parse(buildVietnamIsoDateTime(date, '00:00'));

  const blocks: OccupiedBlock[] = showtimes.map((showtime) => {
    const startMs = Date.parse(showtime.publicStartTime);
    const endMs = Date.parse(showtime.roomReleaseTime);
    const isConflicting =
      proposed !== null && proposed.startMs < endMs && startMs < proposed.endMs;
    return {
      showtime,
      startMs,
      endMs,
      startMin: toDayMinutes(startMs, dayStartMs),
      endMin: toDayMinutes(endMs, dayStartMs),
      startLabel: extractVietnamTime(showtime.publicStartTime),
      endLabel: extractVietnamTime(showtime.roomReleaseTime),
      isConflicting,
    };
  });

  const conflicts = blocks.filter((block) => block.isConflicting);
  const proposedStartMin = proposed ? toDayMinutes(proposed.startMs, dayStartMs) : null;
  const proposedEndMin = proposed ? toDayMinutes(proposed.endMs, dayStartMs) : null;

  // Trục giờ luôn nằm gọn trong ngày (06:00–24:00, hoặc 00:00–24:00 nếu có suất trước 06:00); không hiện 25:00/26:00.
  const allStarts = [
    ...blocks.map((block) => block.startMin),
    ...(proposedStartMin !== null ? [proposedStartMin] : []),
  ];
  const rangeStart = allStarts.some((minute) => minute < DEFAULT_RANGE_START)
    ? 0
    : DEFAULT_RANGE_START;
  const rangeEnd = DEFAULT_RANGE_END;
  const rangeSpan = rangeEnd - rangeStart;

  // Mốc chia giờ đều nhau: mỗi 3 tiếng (06:00–24:00) hoặc 4 tiếng (00:00–24:00).
  const tickStep = rangeStart === 0 ? 4 * 60 : 3 * 60;
  const ticks: number[] = [];
  for (let minute = rangeStart; minute <= rangeEnd; minute += tickStep) {
    ticks.push(minute);
  }

  const toPercent = (minute: number) =>
    Math.min(100, Math.max(0, ((minute - rangeStart) / rangeSpan) * 100));

  const headingLabel = roomName
    ? /^phòng\b/i.test(roomName.trim())
      ? `Lịch ${roomName.trim()} ngày ${formatDateOnly(date)}`
      : `Lịch phòng ${roomName.trim()} ngày ${formatDateOnly(date)}`
    : `Lịch phòng ngày ${formatDateOnly(date)}`;

  const suggestedSlots =
    !isLoading && !isError && blocks.length > 0
      ? computeSuggestedFreeSlots(blocks, totalDurationMinutes)
      : [];

  return (
    <section
      aria-label="Timeline lịch chiếm phòng chiếu"
      className="space-y-3 rounded-lg border border-app-border bg-app-subtle/50 p-3.5 text-xs"
    >
      {/* Tiêu đề & số suất đã xếp */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-app-text">
          <CalendarClock className="h-4 w-4 text-brand" strokeWidth={1.75} aria-hidden="true" />
          <span>{headingLabel}</span>
        </div>
        {!isLoading && !isError && (
          <span className="rounded-full bg-app-surface px-2.5 py-0.5 font-medium text-app-secondary ring-1 ring-app-border">
            {blocks.length === 0 ? 'Trống cả ngày' : `${blocks.length} suất đã chiếm phòng`}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-full rounded-md" />
          <p className="text-app-muted">Đang tải lịch chiếm phòng…</p>
        </div>
      ) : isError ? (
        <p className="text-surface-danger-text">
          Không thể tải lịch chiếm phòng lúc này. Bạn vẫn có thể kiểm tra khi lưu.
        </p>
      ) : (
        <>
          {/* Thanh timeline trực quan */}
          <div className="space-y-1.5">
            <div className="relative h-9 w-full overflow-hidden rounded-md border border-app-border bg-app-surface">
              {/* Vạch chia mốc giờ nền */}
              {ticks.map((tick) => {
                const left = toPercent(tick);
                if (left <= 0 || left >= 100) return null;
                return (
                  <span
                    key={tick}
                    aria-hidden="true"
                    style={{ left: `${left}%` }}
                    className="pointer-events-none absolute inset-y-0 w-px bg-app-border/70"
                  />
                );
              })}

              {/* Các khối suất đã chiếm phòng (từ giờ mở cửa tới giờ trả phòng) */}
              {blocks.map((block) => {
                const left = toPercent(block.startMin);
                const right = toPercent(block.endMin);
                const width = Math.max(1.5, right - left);
                const title = block.showtime.movie?.title ?? `Phim #${block.showtime.movieId}`;
                return (
                  <div
                    key={block.showtime.id}
                    title={`#${block.showtime.id} · ${title} (${block.startLabel}–${block.endLabel})`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    className={cn(
                      'absolute inset-y-1 flex items-center justify-center overflow-hidden rounded px-1 text-[10px] font-semibold text-white transition-colors',
                      block.isConflicting
                        ? 'bg-red-600 ring-1 ring-red-300'
                        : 'bg-slate-600/90',
                    )}
                  >
                    <span className="truncate">{block.startLabel}</span>
                  </div>
                );
              })}

              {/* Khối xem trước suất đang nhập */}
              {proposed && proposedStartMin !== null && proposedEndMin !== null && (
                <div
                  title={`Dự kiến: ${proposed.startLabel}–${proposed.endLabel}`}
                  style={{
                    left: `${toPercent(proposedStartMin)}%`,
                    width: `${Math.max(1.5, toPercent(proposedEndMin) - toPercent(proposedStartMin))}%`,
                  }}
                  className={cn(
                    'pointer-events-none absolute inset-y-0.5 rounded border-2',
                    conflicts.length > 0
                      ? 'border-red-700 bg-red-500/45'
                      : 'border-emerald-700 bg-emerald-500/75',
                  )}
                />
              )}
            </div>

            {/* Nhãn các mốc giờ bên dưới thanh timeline */}
            <div className="relative h-4 text-[10px] font-medium text-app-muted font-tabular">
              {ticks.map((tick, index) => {
                const left = toPercent(tick);
                const label = tick === DAY_MINUTES ? '24:00' : formatMinutesToHHmm(tick);
                return (
                  <span
                    key={tick}
                    style={{ left: `${left}%` }}
                    className={cn(
                      'absolute top-0',
                      index === 0
                        ? 'translate-x-0'
                        : index === ticks.length - 1
                          ? '-translate-x-full'
                          : '-translate-x-1/2',
                    )}
                  >
                    {label}
                  </span>
                );
              })}
            </div>

            {/* Chú thích màu ngắn gọn */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-app-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-slate-600/90" />
                Đã có suất
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm border border-emerald-700 bg-emerald-500/75" />
                Suất đang chọn (trống)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-red-600" />
                Trùng lịch
              </span>
            </div>
          </div>

          {/* Danh sách chi tiết các suất đã chiếm phòng */}
          {blocks.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Danh sách khung giờ đã chiếm">
              {blocks.map((block) => (
                <li
                  key={block.showtime.id}
                  className={cn(
                    'inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-[11px]',
                    block.isConflicting
                      ? 'border-surface-danger-text/30 bg-surface-danger-bg text-surface-danger-text'
                      : 'border-app-border bg-app-surface text-app-text',
                  )}
                >
                  <span className="shrink-0 font-semibold font-tabular">
                    {block.startLabel}–{block.endLabel}
                  </span>
                  <span className="truncate text-app-secondary">
                    {block.showtime.movie?.title ?? `Phim #${block.showtime.movieId}`}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {/* Nút chọn nhanh khung giờ trống */}
          {suggestedSlots.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-app-border pt-2">
              <span className="text-[11px] font-medium text-app-secondary">Giờ trống gợi ý:</span>
              {suggestedSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onSelectTime(slot)}
                  className="cursor-pointer rounded-md border border-app-border-strong bg-app-surface px-2 py-1 text-[11px] font-semibold font-tabular text-app-text transition-colors hover:border-brand hover:text-brand-text-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {slot}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
