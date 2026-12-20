import { UserCog } from 'lucide-react';
import { EUserRole } from '../../../core/types/auth.types';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { AdminUserRecord } from '../types/adminUsers.types';

// Khai báo props cho hộp thoại xác nhận đổi vai trò Nhân viên / Khách hàng.
interface AdminUserRoleModalProps {
  user: AdminUserRecord | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (userId: number, nextRole: EUserRole.CUSTOMER | EUserRole.STAFF) => void;
}

/**
 * Hộp thoại xác nhận chuyển đổi vai trò giữa Khách hàng và Nhân viên rạp.
 */
export function AdminUserRoleModal({
  user,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminUserRoleModalProps) {
  // Xác định vai trò đích dựa trên vai trò hiện tại của tài khoản.
  const isPromotingToStaff = user?.role === EUserRole.CUSTOMER;
  const nextRole: EUserRole.CUSTOMER | EUserRole.STAFF = isPromotingToStaff
    ? EUserRole.STAFF
    : EUserRole.CUSTOMER;
  const nextRoleLabel = isPromotingToStaff ? 'Nhân viên rạp' : 'Khách hàng';

  // Render hộp thoại xác nhận 2 bước kèm cảnh báo thu hồi phiên đăng nhập cũ.
  return (
    <Modal
      isOpen={user !== null}
      onClose={onClose}
      size="sm"
      shouldCloseOnBackdrop={!isSubmitting}
    >
      <Modal.Header
        title={isPromotingToStaff ? 'Cấp quyền nhân viên rạp' : 'Chuyển về tài khoản khách hàng'}
        description="Quyền mới chỉ áp dụng sau khi người dùng đăng nhập lại."
      />
      <Modal.Body className="space-y-3">
        {user && (
          <div className="flex items-start gap-3 rounded-lg border border-app-border bg-app-bg p-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-info-bg text-surface-info-text"
            >
              <UserCog className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div className="space-y-1 text-sm text-app-text">
              <p>
                Chuyển tài khoản <strong className="font-semibold">{user.fullName}</strong> (
                {user.email}) sang vai trò <strong className="font-semibold">{nextRoleLabel}</strong>?
              </p>
              <p className="text-xs text-app-secondary">
                Hệ thống sẽ thu hồi toàn bộ phiên đăng nhập hiện có trên Redis ngay sau khi xác nhận.
              </p>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-surface-danger-text/30 bg-surface-danger-bg px-3.5 py-2.5 text-xs font-medium text-surface-danger-text"
          >
            {errorMessage}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
          Hủy
        </Button>
        {user && (
          <Button
            type="button"
            variant="primary"
            isLoading={isSubmitting}
            onClick={() => onConfirm(user.id, nextRole)}
          >
            Xác nhận đổi vai trò
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
