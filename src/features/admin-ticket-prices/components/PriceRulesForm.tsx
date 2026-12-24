import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import {
  MAX_TIME_SLOTS, priceRulesSchema,
  type PriceRules, type PriceRulesFormValues, type PriceSettings, type PriceTimeSlot,
} from '../types/priceRules.types';

interface PriceRulesFormProps {
  rules: PriceRules;
  isSaving: boolean;
  error: Error | null;
  onSave: (rules: PriceSettings & { timeSlots: PriceTimeSlot[] }) => void;
}

// Nhãn và giải thích ngắn của từng khoản.
const FIELDS: readonly { name: keyof PriceSettings; label: string; hint: string }[] = [
  { name: 'vipSeatSurcharge', label: 'Ghế VIP cộng thêm', hint: 'Cho ghế VIP trong phòng thường và IMAX.' },
  { name: 'coupleSeatSurcharge', label: 'Ghế đôi cộng thêm', hint: 'Cộng sau khi tính giá hai người.' },
  { name: 'format3dSurcharge', label: 'Suất 3D cộng thêm', hint: 'Mỗi người. IMAX không cộng.' },
  { name: 'holidaySurcharge', label: 'Ngày lễ cộng thêm', hint: 'Mỗi người, trên giá cuối tuần.' },
  { name: 'studentDiscount', label: 'Giảm cho học sinh, sinh viên', hint: 'Mỗi vé, không áp dụng ghế đôi.' },
  { name: 'childDiscount', label: 'Giảm cho trẻ em', hint: 'Dưới 13 tuổi, chỉ phim P và K.' },
];

/** Đổi dữ liệu máy chủ thành chuỗi cho ô nhập. */
function toFormValues({ settings, timeSlots }: PriceRules): PriceRulesFormValues {
  return {
    vipSeatSurcharge: String(settings.vipSeatSurcharge),
    coupleSeatSurcharge: String(settings.coupleSeatSurcharge),
    format3dSurcharge: String(settings.format3dSurcharge),
    holidaySurcharge: String(settings.holidaySurcharge),
    studentDiscount: String(settings.studentDiscount),
    childDiscount: String(settings.childDiscount),
    timeSlots: timeSlots.map((slot) => ({ startTime: slot.startTime, amount: String(slot.amount) })),
  };
}

/** Form phụ thu, mức giảm và khung giờ; lưu một lần cho cả bộ. */
export function PriceRulesForm({ rules, isSaving, error, onSave }: PriceRulesFormProps) {
  const { register, control, handleSubmit, reset, formState: { errors, isDirty } } = useForm<PriceRulesFormValues>({
    resolver: zodResolver(priceRulesSchema),
    defaultValues: toFormValues(rules),
  });
  const slots = useFieldArray({ control, name: 'timeSlots' });
  const { settings, timeSlots } = rules;
  // Chỉ nạp lại khi phụ thu hoặc khung giờ đổi; thêm ngày lễ không làm mất phần đang gõ.
  const serverValues = JSON.stringify(toFormValues({ settings, timeSlots, holidays: [] }));
  useEffect(() => {
    const values: PriceRulesFormValues = JSON.parse(serverValues);
    reset(values);
  }, [serverValues, reset]);

  const submit = handleSubmit((values) => onSave({
    vipSeatSurcharge: Number(values.vipSeatSurcharge),
    coupleSeatSurcharge: Number(values.coupleSeatSurcharge),
    format3dSurcharge: Number(values.format3dSurcharge),
    holidaySurcharge: Number(values.holidaySurcharge),
    studentDiscount: Number(values.studentDiscount),
    childDiscount: Number(values.childDiscount),
    timeSlots: values.timeSlots.map((slot) => ({ startTime: slot.startTime, amount: Number(slot.amount) })),
  }));

  return (
    <form noValidate onSubmit={submit} aria-labelledby="price-rules-heading" className="min-w-0 space-y-5 rounded-xl border border-app-border bg-app-surface p-5">
      <div>
        <h2 id="price-rules-heading" className="text-lg font-semibold">Phụ thu và mức giảm (đồng)</h2>
        <p className="mt-1 text-sm text-app-secondary">Giá vé = bảng giá ở trên + các khoản dưới đây. Đơn đã tạo không đổi giá.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {FIELDS.map((field) => (
          <Input key={field.name} label={field.label} inputMode="numeric" helperText={field.hint} error={errors[field.name]?.message} {...register(field.name)} />
        ))}
      </div>

      <fieldset className="space-y-3 border-t border-app-border pt-4">
        <legend className="float-left w-full text-base font-semibold">Khung giờ</legend>
        <p className="clear-both text-sm text-app-secondary">Mỗi khung áp dụng tới lúc khung sau bắt đầu, theo giờ công bố của suất. Nhập số âm để giảm giá.</p>
        {slots.fields.map((slot, index) => (
          <div key={slot.id} className="grid max-w-md grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2 sm:gap-3">
            <div className="min-w-0"><Input type="time" label="Từ" error={errors.timeSlots?.[index]?.startTime?.message} {...register(`timeSlots.${index}.startTime`)} /></div>
            <div className="min-w-0"><Input label="Cộng hoặc trừ" inputMode="text" error={errors.timeSlots?.[index]?.amount?.message} {...register(`timeSlots.${index}.amount`)} /></div>
            <Button variant="ghost" size="sm" className="mt-7" aria-label={`Xóa khung giờ ${index + 1}`} disabled={slots.fields.length === 1} onClick={() => slots.remove(index)}>
              <Trash2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" disabled={slots.fields.length >= MAX_TIME_SLOTS} leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />} onClick={() => slots.append({ startTime: '', amount: '0' })}>Thêm khung giờ</Button>
      </fieldset>

      {error && <p role="alert" className="rounded-lg bg-surface-danger-bg px-3 py-2 text-sm text-surface-danger-text">{error.message}</p>}
      <Button type="submit" isLoading={isSaving} disabled={!isDirty}>Lưu phụ thu</Button>
    </form>
  );
}
