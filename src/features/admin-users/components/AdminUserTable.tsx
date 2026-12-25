import { ChevronLeft, ChevronRight, Lock, Unlock, UserCog, Users } from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import {
  USER_ROLE_META,
  USER_STATUS_META,
  type AdminUserRecord,
} from '../types/adminUsers.types';

// Props cho bảng danh sách người dùng quản trị.
interface AdminUserTableProps {
  users: AdminUserRecord[];
  currentAdminId: number | null;
  pagination?: IPaginationMeta;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onRequestStatusChange: (user: AdminUserRecord) => void;
  onRequestRoleChange: (user: AdminUserRecord) => void;
  onRequestBirthChange: (user: AdminUserRecord) => void;
  onClearFilters: () => void;
  cinemas: Array<{ id: number; name: string }>;
  isSavingCinema: boolean;
  onChangeStaffCinema: (userId: number, cinemaId: number | null) => void;
}

/**
 * Bảng quản lý người dùng: hiển thị thông tin, vai trò (chỉ xem), điểm tích lũy,
 * trạng thái hoạt động và nút Khóa/Mở khóa (chặn tự khóa tài khoản đang đăng nhập).
 */
export function AdminUserTable({
  users,
  currentAdminId,
  pagination,
  isLoading,
  isError,
  errorMessage,
  hasActiveFilters,
  onRetry,
  onPageChange,
  onRequestStatusChange,
  onRequestRoleChange,
  onRequestBirthChange,
  onClearFilters,
  cinemas,
  isSavingCinema,
  onChangeStaffCinema,
}: AdminUserTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonBlock key={index} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách người dùng"
        message={errorMessage ?? 'Đã xảy ra lỗi khi đọc danh sách người dùng.'}
        onRetry={onRetry}
      />
    );
  }

  if (users.length === 0) {
    return (
      <EmptyState
        icon={<Users className="h-7 w-7" strokeWidth={1.75} />}
        title={
          hasActiveFilters
            ? 'Không tìm thấy người dùng phù hợp'
            : 'Chưa có tài khoản người dùng nào'
        }
        description={
          hasActiveFilters
            ? 'Thử đổi từ khóa tìm kiếm, vai trò hoặc trạng thái tài khoản.'
            : 'Danh sách tài khoản đăng ký trong hệ thống sẽ hiển thị tại đây.'
        }
        action={
          hasActiveFilters ? (
            <Button type="button" variant="secondary" onClick={onClearFilters}>
              Xóa bộ lọc
            </Button>
          ) : undefined
        }
      />
    );
  }

  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalItems = pagination?.totalItems ?? users.length;

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Tài khoản</th>
              <th className="px-4 py-3">Vai trò</th>
              <th className="px-4 py-3">Điểm tích lũy</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {users.map((item) => {
              const roleMeta = USER_ROLE_META[item.role];
              const statusMeta = USER_STATUS_META[item.status];
              const isSelf = currentAdminId !== null && item.id === currentAdminId;
              const isBlocked = item.status === EUserStatus.BLOCKED;
              const canChangeRole = !isSelf && item.role !== EUserRole.ADMIN;

              return (
                <tr
                  key={item.id}
                  className="transition-colors duration-150 hover:bg-app-subtle/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-app-text">{item.fullName}</span>
                      {isSelf && <Badge variant="neutral">Tài khoản của bạn</Badge>}
                    </div>
                    <p className="text-xs text-app-secondary">
                      {item.email}
                      {item.phone ? ` · ${item.phone}` : ''}
                    </p>
                    <p className="font-mono text-[11px] text-app-muted font-tabular">
                      Tham gia: {formatVietnamDateTime(item.createdAt)}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
                    {/* Nhân viên chỉ soát được vé của rạp được chọn ở đây */}
                    {item.role === EUserRole.STAFF && (
                      <select
                        aria-label={`Rạp phụ trách của ${item.fullName}`}
                        value={item.cinemaId ?? ''}
                        disabled={isSavingCinema}
                        onChange={(event) =>
                          onChangeStaffCinema(item.id, event.target.value ? Number(event.target.value) : null)
                        }
                        className="mt-2 block w-full max-w-[220px] rounded-lg border border-app-border-strong bg-app-surface px-2 py-1 text-xs"
                      >
                        <option value="">Chưa phân công rạp</option>
                        {cinemas.map((cinema) => (
                          <option key={cinema.id} value={cinema.id}>
                            {cinema.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>

                  <td className="px-4 py-3 font-mono font-semibold text-app-text font-tabular">
                    {item.loyaltyPoints.toLocaleString('vi-VN')} điểm
                  </td>

                  <td className="px-4 py-3">
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      {/* Chỉ khách đã khai ngày sinh mới cần quản lý sửa giúp. */}
                      {item.role === EUserRole.CUSTOMER && item.dateOfBirth && (
                        <Button type="button" variant="ghost" size="sm" aria-label={'Sửa ngày sinh của ' + item.fullName} onClick={() => onRequestBirthChange(item)}>Ngày sinh</Button>
                      )}
                      {canChangeRole && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          leftIcon={<UserCog className="h-3.5 w-3.5" strokeWidth={1.75} />}
                          onClick={() => onRequestRoleChange(item)}
                        >
                          {item.role === EUserRole.CUSTOMER ? 'Cấp quyền NV' : 'Về khách hàng'}
                        </Button>
                      )}
                      {isSelf && !isBlocked ? (
                        <span className="text-xs text-app-muted">Không thể tự khóa</span>
                      ) : (
                        <Button
                          type="button"
                          variant={isBlocked ? 'outline' : 'ghost'}
                          size="sm"
                          className={
                            isBlocked
                              ? undefined
                              : 'text-surface-danger-text hover:bg-surface-danger-bg'
                          }
                          leftIcon={
                            isBlocked ? (
                              <Unlock className="h-3.5 w-3.5" strokeWidth={1.75} />
                            ) : (
                              <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                            )
                          }
                          onClick={() => onRequestStatusChange(item)}
                        >
                          {isBlocked ? 'Mở khóa' : 'Khóa tài khoản'}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Thanh phân trang server */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3 text-xs text-app-secondary">
        <p className="font-mono font-tabular">
          Tổng <strong className="text-app-text">{totalItems}</strong> tài khoản · Trang{' '}
          <strong className="text-app-text">
            {currentPage}/{totalPages}
          </strong>
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Trước
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Sau
          </Button>
        </div>
      </div>
    </div>
  );
}
