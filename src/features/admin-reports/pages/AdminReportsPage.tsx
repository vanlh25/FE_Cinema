import { useMutation, useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Input } from '../../../shared/components/Input';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { patchSearchParams } from '../../../shared/utils/adminPage';
import { isScheduleDate, parsePublicId, todayInVietnam } from '../../../shared/utils/publicSchedule';
import { fetchScheduleCinemas } from '../../showtimes/services/showtimesService';
import { downloadSalesReport, fetchSalesReport, PAYMENT_METHOD_LABELS } from '../services/salesReportApi';

// Mặc định xem từ đầu tháng này.
const firstDayOfMonth = () => todayInVietnam().slice(0, 8) + '01';
const count = (value: number) => value.toLocaleString('vi-VN');

interface ReportTableProps {
  title: string;
  // Cột đầu là tên, các cột sau là số.
  headers: string[];
  rows: Array<{ key: string | number; cells: ReactNode[] }>;
  footer?: string[];
}

/** Một bảng số liệu của báo cáo. */
function ReportTable({ title, headers, rows, footer }: ReportTableProps) {
  return (
    <section aria-label={title} className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      <h2 className="px-4 py-3 font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="px-4 pb-4 text-sm text-app-secondary">Không có số liệu trong khoảng ngày này.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-y border-app-border bg-app-subtle text-xs text-app-secondary">
                {headers.map((header, index) => <th key={header} scope="col" className={'whitespace-nowrap px-4 py-2.5 font-semibold' + (index ? ' text-right' : '')}>{header}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-app-border">
              {rows.map((row) => (
                <tr key={row.key}>
                  {row.cells.map((cell, index) => <td key={headers[index]} className={index ? 'whitespace-nowrap px-4 py-2.5 text-right font-mono font-tabular' : 'px-4 py-2.5'}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
            {footer && (
              <tfoot>
                <tr className="border-t border-app-border-strong font-semibold">
                  {footer.map((cell, index) => <td key={headers[index]} className={index ? 'whitespace-nowrap px-4 py-2.5 text-right font-mono font-tabular' : 'px-4 py-2.5'}>{cell}</td>)}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}

/** Báo cáo bán hàng theo rạp, bắp nước và cách thanh toán, tải được file Excel. */
export default function AdminReportsPage() {
  const [params, setParams] = useSearchParams();
  // Ngày sửa tay sai trên địa chỉ thì dùng mặc định.
  const start = params.get('startDate');
  const end = params.get('endDate');
  const query = {
    startDate: isScheduleDate(start) ? start : firstDayOfMonth(),
    endDate: isScheduleDate(end) ? end : todayInVietnam(),
    cinemaId: parsePublicId(params.get('cinemaId')),
  };
  const isRangeValid = query.startDate <= query.endDate;
  const setFilter = (patch: Record<string, string>) => setParams(patchSearchParams(params, patch));

  const cinemas = useQuery({ queryKey: ['schedule-cinemas'], queryFn: ({ signal }) => fetchScheduleCinemas(signal) });
  const report = useQuery({
    queryKey: ['admin-sales-report', query],
    queryFn: ({ signal }) => fetchSalesReport(query, signal),
    enabled: isRangeValid,
  });
  const download = useMutation({ mutationFn: () => downloadSalesReport(query) });

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Báo cáo bán hàng</h1>
          <p className="mt-1 text-sm text-app-secondary">Tính theo ngày khách trả tiền, không gồm đơn đã hoàn tiền.</p>
        </div>
        <Button variant="outline" disabled={!report.data} isLoading={download.isPending} onClick={() => download.mutate()} leftIcon={<Download className="h-4 w-4" strokeWidth={1.75} />}>Tải Excel</Button>
      </div>
      <div className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-3">
        <Input label="Từ ngày" type="date" value={query.startDate} max={todayInVietnam()} error={isRangeValid ? undefined : 'Ngày bắt đầu không được sau ngày kết thúc.'} onChange={(event) => setFilter({ startDate: event.target.value })} />
        <Input label="Đến ngày" type="date" value={query.endDate} max={todayInVietnam()} onChange={(event) => setFilter({ endDate: event.target.value })} />
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Rạp
          <select value={query.cinemaId ?? ''} onChange={(event) => setFilter({ cinemaId: event.target.value })} className="h-11 rounded-lg border border-app-border-strong bg-app-surface px-3 font-normal focus-visible:outline-brand">
            <option value="">Tất cả rạp</option>
            {cinemas.data?.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
          </select>
        </label>
      </div>
      {download.isError && <p role="alert" className="text-sm text-surface-danger-text">Chưa tải được file. {download.error.message}</p>}

      {!isRangeValid ? null : report.isPending ? <SkeletonBlock className="h-72 w-full rounded-xl" /> : report.isError ? (
        <ErrorState title="Không tải được báo cáo" message={report.error.message} onRetry={() => void report.refetch()} />
      ) : (
        <>
          <ReportTable
            title="Theo rạp"
            headers={['Rạp', 'Số đơn', 'Số vé', 'Tiền bắp nước', 'Doanh thu']}
            rows={report.data.cinemas.map((row) => ({
              key: row.cinemaId,
              cells: [row.cinemaName, count(row.orders), count(row.tickets), formatCurrencyVnd(row.concessionAmount), formatCurrencyVnd(row.revenue)],
            }))}
            footer={['Tổng cộng', count(report.data.totals.orders), count(report.data.totals.tickets), formatCurrencyVnd(report.data.totals.concessionAmount), formatCurrencyVnd(report.data.totals.revenue)]}
          />
          {/* Hai số này khác nhau nên phải nói rõ, tránh trừ nhầm để ra tiền vé. */}
          <p className="text-xs text-app-muted">Tiền bắp nước tính theo giá bán. Doanh thu là số tiền khách đã trả, sau khi trừ mã ưu đãi và điểm.</p>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <ReportTable
              title="Bắp nước"
              headers={['Sản phẩm', 'Số lượng', 'Thành tiền']}
              rows={report.data.concessions.map((row) => ({ key: row.productId, cells: [row.productName, count(row.quantity), formatCurrencyVnd(row.amount)] }))}
            />
            <ReportTable
              title="Cách thanh toán"
              headers={['Cách trả', 'Số đơn', 'Doanh thu']}
              rows={report.data.paymentMethods.map((row) => ({
                key: row.method ?? 'free',
                cells: [row.method ? (PAYMENT_METHOD_LABELS[row.method] ?? 'Khác') : 'Không phải trả tiền', count(row.orders), formatCurrencyVnd(row.revenue)],
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
