import { useController, type Control, type UseFormReturn } from 'react-hook-form';
import { Input } from '../../../shared/components/Input';
import { WEEKDAY_LABELS } from '../../../shared/utils/promotionConditions';
import type { ShowtimeCinemaOption } from '../../admin-showtimes/types/adminShowtimes.types';
import type { PromotionFormValues } from '../types/adminPromotions.types';

interface CheckboxListProps {
  control: Control<PromotionFormValues>;
  name: 'weekdays' | 'cinemaIds';
  legend: string;
  hint: string;
  options: readonly { value: number; label: string }[];
}

/** Nhóm ô chọn nhiều; không chọn ô nào nghĩa là không giới hạn. */
function CheckboxList({ control, name, legend, hint, options }: CheckboxListProps) {
  const { field } = useController({ control, name });
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-app-text">{legend}</legend>
      <div className="flex max-h-40 flex-wrap gap-x-4 gap-y-1 overflow-y-auto">
        {options.map((option) => (
          <label key={option.value} className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={field.value.includes(option.value)}
              onChange={(event) => field.onChange(event.target.checked
                ? [...field.value, option.value]
                : field.value.filter((value) => value !== option.value))}
              className="h-4 w-4 rounded border-app-border-strong accent-brand"
            />
            {option.label}
          </label>
        ))}
      </div>
      <p className="mt-1 text-xs text-app-muted">{hint}</p>
    </fieldset>
  );
}

// Bảy ngày theo số của máy chủ: 1 là thứ Hai.
const WEEKDAY_OPTIONS = WEEKDAY_LABELS.map((label, index) => ({ value: index + 1, label }));

/** Điều kiện áp dụng của mã: đơn tối thiểu, mức giảm tối đa, ngày trong tuần và rạp. */
export function PromotionConditionFields({ form, cinemas, isPercentage }: {
  form: UseFormReturn<PromotionFormValues>;
  cinemas: readonly ShowtimeCinemaOption[];
  isPercentage: boolean;
}) {
  const { register, control, formState: { errors } } = form;
  return (
    <div className="space-y-4 border-t border-app-border pt-4">
      <h3 className="text-sm font-semibold text-app-text">Điều kiện áp dụng</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Đơn tối thiểu (đồng)" inputMode="numeric" placeholder="Bỏ trống nếu không yêu cầu" helperText="Tính trên vé và bắp nước trước khi giảm." error={errors.minOrderAmount?.message} {...register('minOrderAmount')} />
        {/* Mã giảm số tiền cố định thì chính số đó đã là mức tối đa. */}
        {isPercentage && <Input label="Giảm tối đa (đồng)" inputMode="numeric" placeholder="Bỏ trống nếu không giới hạn" error={errors.maxDiscountAmount?.message} {...register('maxDiscountAmount')} />}
      </div>
      <CheckboxList control={control} name="weekdays" legend="Ngày chiếu trong tuần" hint="Tính theo ngày của suất chiếu. Không chọn ngày nào là áp dụng mọi ngày." options={WEEKDAY_OPTIONS} />
      <CheckboxList control={control} name="cinemaIds" legend="Rạp áp dụng" hint="Không chọn rạp nào là áp dụng mọi rạp." options={cinemas.map((cinema) => ({ value: cinema.id, label: cinema.name }))} />
    </div>
  );
}
