import type { IPaginationMeta } from '../../../core/types/api.types';
import type { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import type { BadgeVariant } from '../../../shared/components/Badge';

// Bản ghi người dùng công khai trả về từ GET /users và PUT /users/:id/status.
export interface AdminUserRecord {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  role: EUserRole;
  status: EUserStatus;
  loyaltyPoints: number;
  // Rạp nhân viên được phân công soát vé.
  cinemaId?: number | null;
  createdAt: string;
}

// Tham số lọc và phân trang đồng bộ URL khớp GetUsersQueryDto.
export interface UserListQuery {
  keyword: string;
  role: EUserRole | '';
  status: EUserStatus | '';
  page: number;
  pageSize: number;
}

// Dữ liệu cập nhật một phần cho bộ lọc người dùng.
export type UserFilterPatch = Partial<Pick<UserListQuery, 'keyword' | 'role' | 'status'>>;

// Kết quả phân trang từ GET /users.
export interface UserListResult {
  users: AdminUserRecord[];
  pagination: IPaginationMeta;
}

// Nhãn tiếng Việt và màu badge cho từng vai trò (chế độ chỉ xem).
export const USER_ROLE_META: Record<EUserRole, { label: string; variant: BadgeVariant }> = {
  ADMIN: { label: 'Quản trị viên', variant: 'brand' },
  STAFF: { label: 'Nhân viên', variant: 'info' },
  CUSTOMER: { label: 'Khách hàng', variant: 'neutral' },
};

// Nhãn tiếng Việt và màu badge cho trạng thái tài khoản.
export const USER_STATUS_META: Record<
  EUserStatus,
  { label: string; variant: BadgeVariant }
> = {
  ACTIVE: { label: 'Đang hoạt động', variant: 'success' },
  BLOCKED: { label: 'Đã khóa', variant: 'danger' },
};
