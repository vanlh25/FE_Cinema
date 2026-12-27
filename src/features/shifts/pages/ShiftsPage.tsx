import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { CloseShiftModal } from '../components/CloseShiftModal';
import { OpenShiftForm } from '../components/OpenShiftForm';
import { ShiftFilters } from '../components/ShiftFilters';
import { ShiftTable } from '../components/ShiftTable';
import { ShiftTotals } from '../components/ShiftTotals';
import { SHIFTS_QUERY_KEY, useCurrentShift } from '../hooks/useCurrentShift';
import { describeDifference } from '../services/shiftDifference';
import { fetchShifts, parseShiftQuery, serializeShiftQuery, type ShiftQuery, type ShiftSummary } from '../services/shiftsApi';

/** Ca của chính người đăng nhập: mở ca hoặc xem tiền đang có. */
function CurrentShift({ onClose }: { onClose: (shift: ShiftSummary) => void }) {
  const current = useCurrentShift();
  if (current.isPending) return <SkeletonBlock className="h-56 max-w-md rounded-xl" />;
  if (current.isError) return <ErrorState title="Không tải được ca hiện tại" message={current.error.message} onRetry={() => void current.refetch()} />;
  const shift = current.data;
  if (!shift) return <OpenShiftForm />;
  return (
    <section aria-label="Ca đang mở" className="max-w-md space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <div>
        <h2 className="text-lg font-semibold">Ca đang mở</h2>
        <p className="mt-1 text-sm text-app-secondary">{shift.cinemaName} · từ {formatVietnamDateTime(shift.openedAt)}</p>
      </div>
      <ShiftTotals shift={shift} />
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={() => onClose(shift)}>Chốt ca</Button>
        <Link to="/staff/pos" className="rounded-sm py-2 text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Bán vé</Link>
      </div>
    </section>
  );
}

/**
 * Trang ca bán vé.
 *
 * @param isOverview Quản lý xem ca của mọi nhân viên; nhân viên chỉ thấy ca của mình
 */
export default function ShiftsPage({ isOverview = false }: { isOverview?: boolean }) {
  const [params, setParams] = useSearchParams();
  // Chỉ tính lại bộ lọc khi địa chỉ trang đổi.
  const query = useMemo(() => parseShiftQuery(params), [params]);
  // Ca đang mở hộp chốt.
  const [closing, setClosing] = useState<ShiftSummary | null>(null);
  const [feedback, setFeedback] = useState('');
  const list = useQuery({
    queryKey: [...SHIFTS_QUERY_KEY, 'list', query],
    queryFn: ({ signal }) => fetchShifts(query, signal),
  });
  // Đổi bộ lọc thì về trang 1, chuyển trang thì giữ bộ lọc.
  const updateQuery = (patch: Partial<ShiftQuery>) => setParams(serializeShiftQuery({ ...query, page: 1, ...patch }));
  const startClosing = (shift: ShiftSummary) => {
    setFeedback('');
    setClosing(shift);
  };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Ca bán vé</h1>
      {feedback && <p role="status" className="rounded-lg border border-surface-success-text/25 bg-surface-success-bg px-4 py-3 text-sm text-surface-success-text">{feedback}</p>}
      {!isOverview && <CurrentShift onClose={startClosing} />}
      <section className="space-y-3">
        {!isOverview && <h2 className="text-lg font-semibold">Các ca gần đây</h2>}
        {isOverview && <ShiftFilters query={query} onChange={updateQuery} />}
        {list.isPending && <SkeletonBlock className="h-72 w-full rounded-xl" />}
        {list.isError && <ErrorState title="Không tải được danh sách ca" message={list.error.message} onRetry={() => void list.refetch()} />}
        {list.isSuccess && <ShiftTable shifts={list.data.shifts} pagination={list.data.pagination} onPageChange={(page) => updateQuery({ page })} onClose={startClosing} />}
      </section>
      {closing && (
        <CloseShiftModal
          shift={closing}
          onClose={() => setClosing(null)}
          onClosed={(shift) => {
            setClosing(null);
            setFeedback(`Đã chốt ca của ${shift.staffName}. ${describeDifference(shift.difference ?? 0)}.`);
          }}
        />
      )}
    </div>
  );
}
