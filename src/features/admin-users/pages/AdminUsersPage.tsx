import { CheckCircle2, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../../core/auth/useAuth';
import { Button } from '../../../shared/components/Button';
import { CreateStaffModal } from '../components/CreateStaffModal';
import { AdminUserBirthModal } from '../components/AdminUserBirthModal';
import { AdminUserFilters } from '../components/AdminUserFilters';
import { AdminUserRoleModal } from '../components/AdminUserRoleModal';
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
    isCreatingStaff,
    createStaffMutation,
    openCreateStaff,
    closeCreateStaff,
    birthTargetUser,
    openBirthModal,
    closeBirthModal,
    handleBirthSaved,
    query,
    listQuery,
    isCorrectingPage,
    targetUser,
    roleTargetUser,
    feedbackMessage,
    setFeedbackMessage,
    statusMutation,
    roleMutation,
    cinemaMutation,
    cinemas,
    setFilters,
    clearFilters,
    setPage,
    openStatusModal,
    closeStatusModal,
    openRoleModal,
    closeRoleModal,
  } = useAdminUsers();

  const hasActiveFilters = Boolean(query.keyword || query.role || query.status);
  const statusErrorMessage =
    statusMutation.error instanceof Error ? statusMutation.error.message : null;
  const roleErrorMessage =
    roleMutation.error instanceof Error ? roleMutation.error.message : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
        <div className="min-w-0 sm:flex-1">
        <h1 className="text-2xl font-bold tracking-tight text-app-text">
          Quản lý người dùng &amp; quyền
        </h1>
        <p className="mt-1 text-sm text-app-secondary">
          Tra cứu tài khoản, chuyển đổi vai trò giữa Khách hàng và Nhân viên rạp, kiểm soát trạng
          thái hoạt động và thu hồi phiên đăng nhập khi cần thiết.
        </p>
        </div>
        <Button leftIcon={<UserPlus className="h-4 w-4" strokeWidth={1.75} />} onClick={openCreateStaff}>Thêm nhân viên</Button>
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

      {cinemaMutation.error && (
        <p role="alert" className="text-sm text-surface-danger-text">
          {cinemaMutation.error.message}
        </p>
      )}

      <AdminUserTable
        cinemas={cinemas}
        isSavingCinema={cinemaMutation.isPending}
        onChangeStaffCinema={(userId, cinemaId) => cinemaMutation.mutate({ userId, cinemaId })}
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
        onRequestRoleChange={openRoleModal}
        onRequestBirthChange={openBirthModal}
        onClearFilters={clearFilters}
      />

      {/* Chỉ dựng khi mở để form luôn trống */}
      {isCreatingStaff && (
        <CreateStaffModal
          cinemas={cinemas}
          isSubmitting={createStaffMutation.isPending}
          error={createStaffMutation.error}
          onClose={closeCreateStaff}
          onSubmit={(values) => createStaffMutation.mutate(values)}
        />
      )}

      {birthTargetUser && <AdminUserBirthModal user={birthTargetUser} onClose={closeBirthModal} onSaved={handleBirthSaved} />}

      <AdminUserStatusModal
        user={targetUser}
        isSubmitting={statusMutation.isPending}
        errorMessage={statusErrorMessage}
        onClose={closeStatusModal}
        onConfirm={(userId, nextStatus) => statusMutation.mutate({ userId, nextStatus })}
      />

      <AdminUserRoleModal
        user={roleTargetUser}
        isSubmitting={roleMutation.isPending}
        errorMessage={roleErrorMessage}
        onClose={closeRoleModal}
        onConfirm={(userId, nextRole) => roleMutation.mutate({ userId, nextRole })}
      />
    </div>
  );
}
