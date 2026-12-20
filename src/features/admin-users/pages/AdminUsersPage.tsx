import { CheckCircle2, Info, X } from 'lucide-react';
import { useAuth } from '../../../core/auth/useAuth';
import { AdminUserFilters } from '../components/AdminUserFilters';
import { AdminUserStatusModal } from '../components/AdminUserStatusModal';
import { AdminUserTable } from '../components/AdminUserTable';
import { useAdminUsers } from '../hooks/useAdminUsers';

/**
 * Trang Quản lý người dùng & quyền (/admin/users — P6.11).
 * Hỗ trợ tìm kiếm, lọc theo vai trò/trạng thái, xem vai trò và khóa/mở khóa tài khoản.
 */
export default function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const {
    query,
    listQuery,
    isCorrectingPage,
    targetUser,
    feedbackMessage,
    setFeedbackMessage,
    statusMutation,
    setFilters,
    clearFilters,
    setPage,
    openStatusModal,
    closeStatusModal,
  } = useAdminUsers();

  const hasActiveFilters = Boolean(query.keyword || query.role || query.status);
  const statusErrorMessage =
    statusMutation.error instanceof Error ? statusMutation.error.message : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-app-text">
          Quản lý người dùng &amp; quyền
        </h1>
        <p className="mt-1 text-sm text-app-secondary">
          Tra cứu tài khoản thành viên và nhân viên, kiểm soát trạng thái hoạt động và thu hồi
          phiên đăng nhập khi cần thiết.
        </p>
      </div>

      {/* Ghi chú minh bạch về phạm vi thao tác phân quyền hiện tại */}
      <div className="flex items-start gap-2.5 rounded-xl border border-app-border bg-app-surface px-4 py-3 text-xs text-app-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-surface-info-text" strokeWidth={1.75} />
        <p>
          Vai trò tài khoản hiện hiển thị ở chế độ chỉ xem; thao tác chuyển đổi vai trò giữa Nhân
          viên và Khách hàng chưa được mở ở phiên bản API hiện tại.
        </p>
      </div>

      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-surface-success-text/25 bg-surface-success-bg px-4 py-3 text-sm text-surface-success-text"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setFeedbackMessage(null)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-app-surface/60"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      <AdminUserFilters
        query={query}
        onFilterChange={setFilters}
        onReset={clearFilters}
      />

      <AdminUserTable
        users={listQuery.data?.users ?? []}
        currentAdminId={currentAdmin?.id ?? null}
        pagination={listQuery.data?.pagination}
        isLoading={listQuery.isPending || isCorrectingPage}
        isError={listQuery.isError}
        errorMessage={listQuery.error instanceof Error ? listQuery.error.message : undefined}
        hasActiveFilters={hasActiveFilters}
        onRetry={() => void listQuery.refetch()}
        onPageChange={setPage}
        onRequestStatusChange={openStatusModal}
        onClearFilters={clearFilters}
      />

      <AdminUserStatusModal
        user={targetUser}
        isSubmitting={statusMutation.isPending}
        errorMessage={statusErrorMessage}
        onClose={closeStatusModal}
        onConfirm={(userId, nextStatus) => statusMutation.mutate({ userId, nextStatus })}
      />
    </div>
  );
}
