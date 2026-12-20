import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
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
  const response = await httpClient.put<IApiResponse<AdminUserRecord>>(
    `/users/${userId}/status`,
    { status },
  );
  return unwrapApiData(response.data);
}
