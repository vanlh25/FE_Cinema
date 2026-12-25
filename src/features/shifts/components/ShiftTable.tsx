import { Wallet } from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { describeDifference } from '../services/shiftDifference';
import type { ShiftSummary } from '../services/shiftsApi';

interface ShiftTableProps {
  shifts: ShiftSummary[];
  pagination: IPaginationMeta;
  onPageChange: (page: number) => void;
  onClose: (shift: ShiftSummary) => void;
}

/** Bảng ca bán vé: tiền thu theo từng cách trả và kết quả đếm tiền. */
export function ShiftTable({ shifts, pagination, onPageChange, onClose }: ShiftTableProps) {
  if (shifts.length === 0) {
    return <EmptyState icon={<Wallet className="h-7 w-7" strokeWidth={1.75} />} title="Chưa có ca bán vé nào" description="Ca sẽ hiện ở đây sau khi nhân viên mở ca tại quầy." />;
  }
  // Tối thiểu 1 trang để không hiện "1/0".
  const totalPages = Math.max(1, pagination.totalPages);
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Nhân viên</th>
              <th className="px-4 py-3">Thời gian</th>
              <th className="px-4 py-3 text-right">Tiền mặt</th>
              <th className="px-4 py-3 text-right">Chuyển khoản</th>
              <th className="px-4 py-3 text-right">Thẻ</th>
              <th className="px-4 py-3">Kết quả</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border align-top">
            {shifts.map((shift) => (
              <tr key={shift.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{shift.staffName}</p>
                  <p className="mt-0.5 text-xs text-app-secondary">{shift.cinemaName}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="whitespace-nowrap">{formatVietnamDateTime(shift.openedAt)}</p>
                  <p className="mt-0.5 whitespace-nowrap text-xs text-app-secondary">{shift.closedAt ? 'Chốt ' + formatVietnamDateTime(shift.closedAt) : shift.orderCount + ' đơn'}</p>
                </td>
                <td className="px-4 py-3 text-right">
                  <p className="whitespace-nowrap font-mono font-tabular">{formatCurrencyVnd(shift.cashTotal)}</p>
                  <p className="mt-0.5 whitespace-nowrap text-xs text-app-secondary">Đầu ca {formatCurrencyVnd(shift.openingCash)}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-tabular">{formatCurrencyVnd(shift.transferTotal)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-tabular">{formatCurrencyVnd(shift.cardTotal)}</td>
                <td className="px-4 py-3">
                  {shift.difference === null ? (
                    // Ca đang mở: nhân viên chốt ca của mình, quản lý chốt giúp khi cần.
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">Đang mở</Badge>
                      <Button size="sm" variant="outline" aria-label={'Chốt ca của ' + shift.staffName} onClick={() => onClose(shift)}>Chốt ca</Button>
                    </div>
                  ) : (
                    <>
                      <Badge variant={shift.difference === 0 ? 'success' : 'warning'}>{describeDifference(shift.difference)}</Badge>
                      {shift.note && <p className="mt-1 max-w-56 break-words text-xs text-app-secondary">{shift.note}</p>}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3 text-xs text-app-secondary">
        <p>Tổng {pagination.totalItems} ca · Trang {pagination.page}/{totalPages}</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)}>Trước</Button>
          <Button size="sm" variant="outline" disabled={pagination.page >= totalPages} onClick={() => onPageChange(pagination.page + 1)}>Sau</Button>
        </div>
      </div>
    </div>
  );
}
