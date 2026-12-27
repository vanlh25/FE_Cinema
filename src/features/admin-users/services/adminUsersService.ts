import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import type { CreateStaffValues } from '../types/createStaffSchema';
import type {
  AdminUserRecord,
  UserListQuery,
  UserListResult,
} from '../types/adminUsers.types';

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

const VALID_ROLES = new Set<EUserRole>([EUserRole.ADMIN, EUserRole.STAFF, EUserRole.CUSTOMER]);
const VALID_STATUSES = new Set<EUserStatus>([EUserStatus.ACTIVE, EUserStatus.BLOCKED]);

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : fallback;
}

/** Đọc bộ lọc danh sách người dùng từ URL khớp GetUsersQueryDto. */
export function parseUserQuery(params: URLSearchParams): UserListQuery {
  const rawRole = (params.get('role') ?? '').trim();
  const role = VALID_ROLES.has(rawRole as EUserRole) ? (rawRole as EUserRole) : '';
  const rawStatus = (params.get('status') ?? '').trim();
  const status = VALID_STATUSES.has(rawStatus as EUserStatus)
    ? (rawStatus as EUserStatus)
    : '';
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  return {
    keyword: (params.get('keyword') ?? '').trim().slice(0, 100),
    role,
    status,
    page,
    pageSize,
  };
}

/** Chuyển bộ lọc người dùng thành URLSearchParams để đồng bộ URL. */
export function serializeUserQuery(
  query: UserListQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of ['keyword', 'role', 'status', 'page', 'pageSize']) {
    next.delete(key);
  }
  if (query.keyword) next.set('keyword', query.keyword);
  if (query.role) next.set('role', query.role);
  if (query.status) next.set('status', query.status);
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  return next;
}

/** Lấy danh sách người dùng có lọc và phân trang từ GET /users. */
export async function fetchAdminUsers(
  query: UserListQuery,
  signal: AbortSignal,
): Promise<UserListResult> {
  const response = await httpClient.get<IApiResponse<AdminUserRecord[]>>('/users', {
    params: {
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      role: query.role || undefined,
      status: query.status || undefined,
    },
    signal,
  });
  const users = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang người dùng.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { users, pagination: response.data.pagination };
}

/** Khóa hoặc mở khóa tài khoản người dùng qua PUT /users/:id/status (chỉ ADMIN). */
export async function updateAdminUserStatus(
  userId: number,
  status: EUserStatus,
): Promise<AdminUserRecord> {
  // Gửi trạng thái hoạt động mới tới endpoint chỉ dành cho quản trị viên.
  const response = await httpClient.put<IApiResponse<AdminUserRecord>>(
    `/users/${userId}/status`,
    { status },
  );
  // Giải nén bản ghi người dùng sau khi máy chủ cập nhật thành công.
  return unwrapApiData(response.data);
}

/** Chuyển đổi vai trò tài khoản giữa Khách hàng và Nhân viên qua PUT /users/:id/role (chỉ ADMIN). */
export async function updateAdminUserRole(
  userId: number,
  role: EUserRole.CUSTOMER | EUserRole.STAFF,
): Promise<AdminUserRecord> {
  // Gửi vai trò mới tới máy chủ để cập nhật quyền và thu hồi phiên đăng nhập cũ.
  const response = await httpClient.put<IApiResponse<AdminUserRecord>>(
    `/users/${userId}/role`,
    { role },
  );
  // Trả về bản ghi tài khoản mới nhất sau khi đổi vai trò.
  return unwrapApiData(response.data);
}

/** Tạo tài khoản nhân viên kèm rạp phụ trách qua POST /users/staff (chỉ ADMIN). */
export async function createStaff(values: CreateStaffValues): Promise<{ user: AdminUserRecord; isInviteSent: boolean }> {
  const response = await httpClient.post<IApiResponse<{ user: AdminUserRecord; isInviteSent: boolean }>>('/users/staff', {
    fullName: values.fullName,
    email: values.email,
    // Bỏ số điện thoại trống thay vì gửi chuỗi rỗng.
    phone: values.phone || undefined,
    cinemaId: Number(values.cinemaId),
  });
  return unwrapApiData(response.data);
}

/** Sửa ngày sinh khách khai nhầm qua PUT /users/:id/date-of-birth (chỉ ADMIN). */
export async function correctDateOfBirth(userId: number, dateOfBirth: string): Promise<AdminUserRecord> {
  const response = await httpClient.put<IApiResponse<AdminUserRecord>>(`/users/${userId}/date-of-birth`, { dateOfBirth });
  return unwrapApiData(response.data);
}

/** Phân công rạp soát vé cho nhân viên qua PUT /users/:id/cinema (chỉ ADMIN). */
export async function updateStaffCinema(
  userId: number,
  cinemaId: number | null,
): Promise<AdminUserRecord> {
  // Gửi rạp mới (null là bỏ phân công) lên máy chủ.
  const response = await httpClient.put<IApiResponse<AdminUserRecord>>(
    `/users/${userId}/cinema`,
    { cinemaId },
  );
  // Trả về bản ghi tài khoản sau khi cập nhật.
  return unwrapApiData(response.data);
}
