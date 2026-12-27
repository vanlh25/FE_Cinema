import { cn } from '../../../core/utils/formatters';
import { labelScheduleDate, shortScheduleDate } from '../../../shared/utils/publicSchedule';

// Các ngày chọn được và ngày đang xem, dạng YYYY-MM-DD theo giờ Việt Nam.
interface DateStripProps {
  dates: string[];
  selected: string;
  onSelect: (date: string) => void;
}

/** Thanh chọn ngày cuộn ngang, đổi ngày bằng một lần bấm. */
export function DateStrip({ dates, selected, onSelect }: DateStripProps) {
  return (
    <div role="group" aria-label="Chọn ngày chiếu" className="flex snap-x gap-2 overflow-x-auto pb-2">
      {dates.map((date) => {
        // Tách thứ và ngày để hai dòng thẳng hàng giữa các ô.
        const { weekday, day } = shortScheduleDate(date);
        const isSelected = date === selected;
        return (
          <button
            key={date}
            type="button"
            aria-pressed={isSelected}
            aria-label={labelScheduleDate(date)}
            onClick={() => onSelect(date)}
            className={cn(
              'flex min-h-14 min-w-[4.75rem] shrink-0 cursor-pointer snap-start flex-col items-center justify-center rounded-lg border px-3 text-xs transition-colors duration-150 focus-visible:outline-brand',
              isSelected
                ? 'border-brand bg-brand text-white'
                : 'border-app-border-strong bg-app-surface text-app-secondary hover:bg-app-subtle',
            )}
          >
            <span>{weekday}</span>
            <span className="mt-0.5 font-mono text-base font-semibold font-tabular">{day}</span>
          </button>
        );
      })}
    </div>
  );
}
