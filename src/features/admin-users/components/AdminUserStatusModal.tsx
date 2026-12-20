import { AlertTriangle } from 'lucide-react';
import { EUserStatus } from '../../../core/types/auth.types';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import { USER_ROLE_META, type AdminUserRecord } from '../types/adminUsers.types';

// Props cho hộp thoại xác nhận khóa hoặc mở khóa tài khoản người dùng.
interface AdminUserStatusModalProps {
  user: AdminUserRecord | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (userId: number, nextStatus: EUserStatus) => void;
}

/**
 * Hộp thoại xác nhận khóa hoặc mở khóa tài khoản người dùng.
 * Giải thích rõ khi khóa sẽ thu hồi toàn bộ phiên đăng nhập hiện có trên hệ thống.
 */
export function AdminUserStatusModal({
  user,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminUserStatusModalProps) {
  const isBlocking = user?.status === EUserStatus.ACTIVE;
  const nextStatus = isBlocking ? EUserStatus.BLOCKED : EUserStatus.ACTIVE;

  return (
    <Modal isOpen={user !== null} onClose={onClose} size="sm">
      <Modal.Header
        title={isBlocking ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản'}
        description={
          isBlocking
            ? 'Tài khoản bị khóa sẽ lập tức bị thu hồi mọi phiên đăng nhập và không thể truy cập hệ thống.'
            : 'Tài khoản sẽ được phép đăng nhập và sử dụng hệ thống trở lại.'
        }
      />

      <Modal.Body className="space-y-3 text-sm text-app-secondary">
        {user && (
          <div className="rounded-lg border border-app-border bg-app-subtle/60 p-3">
            <p className="font-semibold text-app-text">{user.fullName}</p>
            <p className="mt-0.5 text-xs text-app-secondary">
              {user.email} · {USER_ROLE_META[user.role].label}
            </p>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
          Hủy
        </Button>
        {user && (
          <Button
            type="button"
            variant={isBlocking ? 'danger' : 'primary'}
            isLoading={isSubmitting}
            onClick={() => onConfirm(user.id, nextStatus)}
          >
            {isBlocking ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
