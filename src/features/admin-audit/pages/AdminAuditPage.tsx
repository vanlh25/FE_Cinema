import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Input } from '../../../shared/components/Input';
import { PagerBar } from '../../../shared/components/PagerBar';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue';
import { fetchAdminPage, patchSearchParams } from '../../../shared/utils/adminPage';
import { isScheduleDate, parsePublicId } from '../../../shared/utils/publicSchedule';
import { AUDIT_AREA_LABELS, describeAuditDetails, type AuditLog } from '../services/auditLabels';

// Chờ người dùng ngừng gõ rồi mới tìm.
const SEARCH_DELAY_MS = 350;

/** Nhật ký thao tác của quản lý và nhân viên, chỉ xem. */
export default function AdminAuditPage() {
  const [params, setParams] = useSearchParams();
  const area = params.get('area') ?? '';
  const start = params.get('startDate');
  const end = params.get('endDate');
  const keyword = params.get('keyword') ?? '';
  // Ô tìm giữ chữ đang gõ, địa chỉ trang chỉ đổi khi ngừng gõ.
  const [text, setText] = useState(keyword);
  const settledText = useDebouncedValue(text, SEARCH_DELAY_MS).trim();
  useEffect(() => {
    if (settledText !== keyword) setParams((current) => patchSearchParams(current, { keyword: settledText }), { replace: true });
    // Chỉ chạy khi chữ đã ngừng gõ; nút Back tự đổi keyword không được ghi đè lại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settledText]);

  const query = {
    page: parsePublicId(params.get('page')) ?? 1,
    pageSize: 20,
    area: Object.hasOwn(AUDIT_AREA_LABELS, area) ? area : '',
    startDate: isScheduleDate(start) ? start : '',
    endDate: isScheduleDate(end) ? end : '',
    keyword,
  };
  const setFilter = (patch: Record<string, string>) => setParams(patchSearchParams(params, patch));
  const logs = useQuery({ queryKey: ['admin-audit-logs', query], queryFn: ({ signal }) => fetchAdminPage<AuditLog>('/audit-logs', query, signal) });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">Nhật ký thao tác</h1>
      <div className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Tìm người hoặc mã" maxLength={100} value={text} onChange={(event) => setText(event.target.value)} />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Nhóm
          <select value={query.area} onChange={(event) => setFilter({ area: event.target.value })} className="h-11 rounded-lg border border-app-border-strong bg-app-surface px-3 font-normal focus-visible:outline-brand">
            <option value="">Tất cả</option>
            {Object.entries(AUDIT_AREA_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <Input label="Từ ngày" type="date" value={query.startDate} onChange={(event) => setFilter({ startDate: event.target.value })} />
        <Input label="Đến ngày" type="date" value={query.endDate} onChange={(event) => setFilter({ endDate: event.target.value })} />
      </div>
      {logs.isPending ? <SkeletonBlock className="h-72 w-full rounded-xl" /> : logs.isError ? (
        <ErrorState title="Không tải được nhật ký" message={logs.error.message} onRetry={() => void logs.refetch()} />
      ) : logs.data.pagination.totalItems === 0 ? (
        <EmptyState icon={<History className="h-6 w-6" strokeWidth={1.75} />} title="Chưa có thao tác nào" description="Mỗi lần quản lý hoặc nhân viên thay đổi dữ liệu sẽ được ghi lại ở đây." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-app-border bg-app-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-app-border bg-app-subtle text-xs text-app-secondary">
                  <th scope="col" className="px-4 py-3 font-semibold">Thời gian</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Người thao tác</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Thao tác</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border align-top">
                {logs.data.items.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-app-secondary">{formatVietnamDateTime(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{log.actorName}</p>
                      <p className="text-xs text-app-secondary">{log.actorRole === 'ADMIN' ? 'Quản lý' : 'Nhân viên'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{log.action}</p>
                      {log.targetId && <p className="break-all font-mono text-xs text-app-secondary">{log.targetId}</p>}
                    </td>
                    <td className="max-w-md break-words px-4 py-3 text-app-secondary">{describeAuditDetails(log.details) || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PagerBar pagination={logs.data.pagination} unit="thao tác" onPageChange={(page) => setFilter({ page: String(page) })} />
        </div>
      )}
    </div>
  );
}
