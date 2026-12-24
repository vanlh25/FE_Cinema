import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { usePriceRules } from '../hooks/usePriceRules';
import { HolidayCard } from './HolidayCard';
import { PriceRulesForm } from './PriceRulesForm';

/** Phần phụ thu, khung giờ và ngày lễ dưới bảng giá gốc. */
export function PriceRulesSection({ onDone }: { onDone: (message: string) => void }) {
  const { rules, save, add, remove } = usePriceRules(onDone);
  if (rules.isPending) return <SkeletonBlock className="h-72 w-full rounded-xl" />;
  if (rules.isError) return <ErrorState title="Không thể tải phụ thu" message={rules.error.message} onRetry={() => void rules.refetch()} />;
  return (
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <PriceRulesForm rules={rules.data} isSaving={save.isPending} error={save.error} onSave={(values) => save.mutate(values)} />
      <HolidayCard holidays={rules.data.holidays} isBusy={add.isPending || remove.isPending} error={add.error ?? remove.error} onAdd={add.mutateAsync} onRemove={(id) => remove.mutate(id)} />
    </div>
  );
}
