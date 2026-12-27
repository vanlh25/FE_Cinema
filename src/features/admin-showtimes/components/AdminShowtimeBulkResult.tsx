import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { BulkCreateShowtimeResult } from '../types/adminShowtimes.types';

// Props cho khung tóm tắt kết quả trả về từ POST /showtimes/bulk.
interface AdminShowtimeBulkResultProps {
  // Dữ liệu kết quả giao dịch đã hoàn tất từ BE_Cinema.
  result: BulkCreateShowtimeResult;
}

/**
 * Hiển thị kết quả sau khi POST /showtimes/bulk hoàn tất thành công:
 * tổng số suất đã tạo, số khung giờ bị bỏ qua và chi tiết từng khung giờ xung đột.
 */
export function AdminShowtimeBulkResult({ result }: AdminShowtimeBulkResultProps) {
  // Phân biệt trường hợp tạo được ít nhất 1 suất với trường hợp toàn bộ khung giờ bị bỏ qua.
  const hasCreatedAny = result.successCount > 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        hasCreatedAny
          ? 'space-y-3 rounded-lg border border-surface-success-text/25 bg-surface-success-bg/60 p-3.5 text-sm'
          : 'space-y-3 rounded-lg border border-surface-warning-text/30 bg-surface-warning-bg p-3.5 text-sm'
      }
    >
      {/* Dòng tóm tắt số lượng tạo thành công và số khung giờ xung đột */}
      <div className="flex items-start gap-2">
        {hasCreatedAny ? (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-surface-success-text"
            strokeWidth={1.75}
          />
        ) : (
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-surface-warning-text"
            strokeWidth={1.75}
          />
        )}
        <div className="min-w-0">
          <p className="font-semibold text-app-text">
            {hasCreatedAny
              ? `Đã tạo thành công ${result.successCount} suất chiếu.`
              : 'Không có suất chiếu nào được tạo.'}
          </p>
          {result.failedCount > 0 && (
            <p className="mt-0.5 text-xs text-app-secondary">
              Có{' '}
              <strong className="font-mono font-tabular text-app-text">
                {result.failedCount}
              </strong>{' '}
              khung giờ bị bỏ qua do kẹt lịch phòng hoặc vượt ngày ngừng chiếu.
            </p>
          )}
        </div>
      </div>

      {/* Bảng liệt kê từng khung giờ bị bỏ qua cùng lý do từ BE */}
      {result.failedSlots.length > 0 && (
        <div className="max-h-44 overflow-y-auto rounded-lg border border-app-border bg-app-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-app-border bg-app-subtle text-app-secondary">
                <th className="px-3 py-2 font-semibold">Khung giờ bị bỏ qua</th>
                <th className="px-3 py-2 font-semibold">Lý do từ hệ thống</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-app-border">
              {result.failedSlots.map((slot, index) => (
                <tr key={`${slot.date}-${index}`}>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono font-tabular text-app-text">
                    {slot.date}
                  </td>
                  <td className="px-3 py-1.5 text-app-secondary">{slot.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
