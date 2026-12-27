import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import type { LayoutSeat, RoomLayout } from '../types/seatLayout.types';
import type {
  AdminCinema,
  AdminRoom,
  AdminSeat,
  CinemaFormValues,
  CinemaListQuery,
  CinemaListResult,
  RoomFormValues,
} from '../types/adminCinemas.types';

// Các giới hạn khớp với PaginationQueryDto & GetCinemasQueryDto của BE_Cinema.
const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

/** Đọc số nguyên dương an toàn từ URLSearchParams. */
function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : fallback;
}

/** Chuẩn hóa tham số URL thành truy vấn lọc rạp hợp lệ cho GET /cinemas. */
export function parseCinemaQuery(params: URLSearchParams): CinemaListQuery {
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  return {
    name: (params.get('name') ?? '').trim().slice(0, 120),
    address: (params.get('address') ?? '').trim().slice(0, 255),
    phone: (params.get('phone') ?? '').trim().slice(0, 20),
    email: (params.get('email') ?? '').trim().slice(0, 120),
    page,
    pageSize,
  };
}

/** Ghi bộ lọc rạp lên URLSearchParams và dùng trực tiếp cho Axios params. */
export function serializeCinemaQuery(
  query: CinemaListQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of ['name', 'address', 'phone', 'email', 'page', 'pageSize']) {
    next.delete(key);
  }
  if (query.name) next.set('name', query.name);
  if (query.address) next.set('address', query.address);
  if (query.phone) next.set('phone', query.phone);
  if (query.email) next.set('email', query.email);
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  return next;
}

/** Chuẩn hóa payload thêm/sửa rạp, không gửi phone/email rỗng để tránh lỗi validation BE. */
function buildCinemaPayload(values: CinemaFormValues) {
  const payload: {
    name: string;
    address: string;
    city: string;
    status: CinemaFormValues['status'];
    phone?: string;
    email?: string;
  } = {
    name: values.name.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    status: values.status,
  };
  const phone = values.phone.trim();
  const email = values.email.trim();
  if (phone) payload.phone = phone;
  if (email) payload.email = email;
  return payload;
}

/** Lấy danh sách rạp chiếu có lọc và phân trang từ server. */
export async function fetchAdminCinemas(
  query: CinemaListQuery,
  signal: AbortSignal,
): Promise<CinemaListResult> {
  const response = await httpClient.get<IApiResponse<AdminCinema[]>>('/cinemas', {
    params: serializeCinemaQuery(query),
    signal,
  });
  const cinemas = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError('Không nhận được thông tin phân trang rạp chiếu.', 502, 'MISSING_PAGINATION');
  }
  return { cinemas, pagination: response.data.pagination };
}

/** Lấy chi tiết 1 rạp theo ID để hiển thị tiêu đề ở trang quản lý phòng chiếu. */
export async function fetchAdminCinemaById(
  cinemaId: number,
  signal: AbortSignal,
): Promise<AdminCinema> {
  const response = await httpClient.get<IApiResponse<AdminCinema>>(`/cinemas/${cinemaId}`, {
    signal,
  });
  return unwrapApiData(response.data);
}

/** Tạo rạp chiếu mới. */
export async function createAdminCinema(values: CinemaFormValues): Promise<AdminCinema> {
  const response = await httpClient.post<IApiResponse<AdminCinema>>(
    '/cinemas',
    buildCinemaPayload(values),
  );
  return unwrapApiData(response.data);
}

/** Cập nhật thông tin rạp chiếu. */
export async function updateAdminCinema(
  cinemaId: number,
  values: CinemaFormValues,
  isConfirmed: boolean,
): Promise<AdminCinema> {
  // Cờ xác nhận chỉ có ý nghĩa khi ngưng rạp còn suất đã bán vé.
  const response = await httpClient.put<IApiResponse<AdminCinema>>(
    `/cinemas/${cinemaId}`,
    { ...buildCinemaPayload(values), isConfirmed },
  );
  return unwrapApiData(response.data);
}

/** Tải ảnh rạp lên, thay ảnh cũ nếu có. */
export async function uploadCinemaImage(cinemaId: number, file: File): Promise<AdminCinema> {
  // Tên trường 'image' khớp với nơi nhận tệp ở máy chủ.
  const body = new FormData();
  body.append('image', file);
  const response = await httpClient.post<IApiResponse<AdminCinema>>(`/cinemas/${cinemaId}/image`, body);
  return unwrapApiData(response.data);
}

/** Xóa rạp chiếu (chỉ ADMIN và chỉ thành công khi không còn phòng chiếu trực thuộc). */
export async function deleteAdminCinema(cinemaId: number): Promise<void> {
  await httpClient.delete<IApiResponse<null>>(`/cinemas/${cinemaId}`);
}

/** Lấy danh sách phòng chiếu trực thuộc một rạp. */
export async function fetchRoomsByCinema(
  cinemaId: number,
  signal: AbortSignal,
): Promise<AdminRoom[]> {
  const response = await httpClient.get<IApiResponse<AdminRoom[]>>(
    `/cinemas/${cinemaId}/rooms`,
    { signal },
  );
  return unwrapApiData(response.data);
}

/** Lấy toàn bộ ghế thực tế (gồm trạng thái EMPTY/MAINTENANCE và nhãn) của 1 phòng. */
export async function fetchSeatsByRoom(
  roomId: number,
  signal: AbortSignal,
): Promise<AdminSeat[]> {
  const response = await httpClient.get<IApiResponse<AdminSeat[]>>(
    `/cinemas/rooms/${roomId}/seats`,
    { signal },
  );
  return unwrapApiData(response.data);
}

/** Tạo phòng chiếu mới kèm sinh sơ đồ ghế tự động theo cấu hình loại phòng trên BE. */
export async function createAdminRoom(
  cinemaId: number,
  values: RoomFormValues,
): Promise<AdminRoom> {
  const response = await httpClient.post<IApiResponse<AdminRoom>>(
    `/cinemas/${cinemaId}/rooms`,
    {
      name: values.name.trim(),
      roomType: values.roomType,
      status: values.status,
    },
  );
  return unwrapApiData(response.data);
}

/** Cập nhật phòng chiếu (đổi loại phòng sẽ bị chặn 409 nếu đã có suất chiếu hoặc vé). */
export async function updateAdminRoom(
  roomId: number,
  values: RoomFormValues,
  isConfirmed: boolean,
): Promise<AdminRoom> {
  const response = await httpClient.put<IApiResponse<AdminRoom>>(
    `/cinemas/rooms/${roomId}`,
    {
      name: values.name.trim(),
      roomType: values.roomType,
      status: values.status,
      isConfirmed,
    },
  );
  return unwrapApiData(response.data);
}

/** Xóa phòng chiếu (chỉ ADMIN; bị chặn 409 nếu đã có suất chiếu hoặc vé). */
export async function deleteAdminRoom(roomId: number): Promise<void> {
  await httpClient.delete<IApiResponse<null>>(`/cinemas/rooms/${roomId}`);
}

/** Sinh lại toàn bộ sơ đồ ghế cố định của phòng theo loại phòng (chỉ ADMIN; chặn 409 nếu đang sử dụng). */
export async function regenerateRoomSeats(roomId: number): Promise<AdminSeat[]> {
  // Gửi lệnh khởi tạo lại toàn bộ ghế của phòng chiếu.
  const response = await httpClient.post<IApiResponse<AdminSeat[]>>(
    `/cinemas/rooms/${roomId}/generate-seats`,
    {},
  );
  // Giải nén danh sách ghế mới được tạo từ máy chủ.
  return unwrapApiData(response.data);
}

/** Chuyển trạng thái hoạt động / bảo trì cho một ghế lẻ qua PATCH /cinemas/rooms/:roomId/seats/:seatId/status. */
export async function updateAdminSeatStatus(
  roomId: number,
  seatId: number,
  status: AdminSeat['status'],
): Promise<AdminSeat> {
  // Gửi trạng thái ghế mới tới endpoint bảo trì ghế lẻ của phòng.
  const response = await httpClient.patch<IApiResponse<AdminSeat>>(
    `/cinemas/rooms/${roomId}/seats/${seatId}/status`,
    { status },
  );
  // Trả về bản ghi ghế sau khi máy chủ cập nhật thành công.
  return unwrapApiData(response.data);
}

/** Sơ đồ để vẽ, kèm ghế nào đang có khách. */
export async function fetchRoomLayout(roomId: number, signal: AbortSignal): Promise<RoomLayout> {
  const response = await httpClient.get<IApiResponse<RoomLayout>>(`/cinemas/rooms/${roomId}/layout`, { signal });
  return unwrapApiData(response.data);
}

/** Lưu toàn bộ sơ đồ; ghế không có trong danh sách sẽ bị gỡ khỏi phòng. */
export async function saveRoomLayout(roomId: number, seats: readonly LayoutSeat[]): Promise<RoomLayout> {
  const response = await httpClient.put<IApiResponse<RoomLayout>>(`/cinemas/rooms/${roomId}/layout`, {
    // Chỉ gửi phần máy chủ cần, hai cờ khóa do máy chủ tự kiểm tra lại.
    seats: seats.map(({ id, row, number, seatType, gridRow, gridColumn }) => ({ id, row, number, seatType, gridRow, gridColumn })),
  });
  return unwrapApiData(response.data);
}
