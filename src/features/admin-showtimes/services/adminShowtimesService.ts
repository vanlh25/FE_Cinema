import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import type { AdminCinema, AdminRoom } from '../../admin-cinemas/types/adminCinemas.types';
import type { MovieListItem } from '../../movies/types/movies.types';
import {
  DEFAULT_POST_BUFFER_MINUTES,
  DEFAULT_PRE_SHOW_MINUTES,
  type AdminMovieFormat,
  type AdminShowtimeRecord,
  type AdminShowtimeStatus,
  type BulkCreateShowtimePayload,
  type BulkCreateShowtimeResult,
  type CreateShowtimePayload,
  type ShowtimeCinemaOption,
  type ShowtimeFormValues,
  type ShowtimeListQuery,
  type ShowtimeListResult,
  type ShowtimeMovieOption,
  type UpdateShowtimePayload,
} from '../types/adminShowtimes.types';
import { DATE_INPUT_REGEX, TIME_SLOT_REGEX } from '../types/showtimeSchemas';

// Các hằng số phân trang khớp PaginationQueryDto của BE_Cinema.
const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
// Một dòng phim từ API danh sách, kèm ngày ngừng chiếu dùng để giới hạn lịch.
type ShowtimeMovieRecord = MovieListItem & { screeningEndDate: string | null };
const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh';
const VIETNAM_OFFSET = '+07:00';

// Tập trạng thái hợp lệ để xác thực tham số từ URL.
const VALID_STATUSES = new Set<AdminShowtimeStatus>([
  'SCHEDULED',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
]);

// Bộ trích xuất ngày YYYY-MM-DD theo múi giờ Việt Nam.
const vietnamDateOnlyFormatter = new Intl.DateTimeFormat('en-CA', {
  // Cố định múi giờ Việt Nam tránh lệch ngày khi suất chiếu vào 00:00–06:59.
  timeZone: VIETNAM_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// Bộ trích xuất giờ HH:mm theo múi giờ Việt Nam.
const vietnamTimeOnlyFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: VIETNAM_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Đọc số nguyên dương tùy chọn từ URLSearchParams (trả về null nếu rỗng hoặc sai). */
function parseOptionalPositiveInt(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : null;
}

/** Đọc số nguyên dương có giá trị dự phòng từ URLSearchParams. */
function parsePositiveInt(value: string | null, fallback: number): number {
  return parseOptionalPositiveInt(value) ?? fallback;
}

/** Lấy ngày hôm nay định dạng YYYY-MM-DD theo múi giờ Việt Nam. */
export function getTodayVietnamDate(): string {
  return vietnamDateOnlyFormatter.format(new Date());
}

/** Trích xuất ngày YYYY-MM-DD theo giờ Việt Nam từ chuỗi ISO trả về bởi BE. */
export function extractVietnamDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return getTodayVietnamDate();
  return vietnamDateOnlyFormatter.format(parsed);
}

/** Trích xuất giờ HH:mm theo giờ Việt Nam từ chuỗi ISO trả về bởi BE. */
export function extractVietnamTime(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '19:00';
  return vietnamTimeOnlyFormatter.format(parsed);
}

/** Ghép ngày YYYY-MM-DD và giờ HH:mm thành chuỗi ISO có múi giờ Việt Nam (+07:00). */
export function buildVietnamIsoDateTime(date: string, time: string): string {
  return `${date}T${time}:00${VIETNAM_OFFSET}`;
}

/**
 * Tính trước các mốc thời gian vận hành phòng chiếu (mở cửa → chiếu phim → kết thúc → trả phòng)
 * để quản trị viên đối chiếu trước khi bấm lưu.
 */
export function calculateShowtimePreview(params: {
  showDate: string;
  showTime: string;
  durationMinutes: number;
  preShowMinutes: number;
  postMovieBufferMinutes: number;
}): {
  publicStart: string;
  movieStart: string;
  movieEnd: string;
  roomRelease: string;
} | null {
  // Trả về null nếu ngày hoặc giờ nhập chưa đầy đủ.
  if (!DATE_INPUT_REGEX.test(params.showDate) || !TIME_SLOT_REGEX.test(params.showTime)) {
    return null;
  }
  // Tạo mốc mở cửa theo giờ Việt Nam.
  const startDate = new Date(buildVietnamIsoDateTime(params.showDate, params.showTime));
  if (Number.isNaN(startDate.getTime())) return null;
  // Tính lần lượt các mốc thời gian bằng cộng phút giống ShowtimeService.calculateTimeSlots.
  const movieStartDate = new Date(startDate.getTime() + params.preShowMinutes * 60_000);
  const movieEndDate = new Date(
    movieStartDate.getTime() + Math.max(0, params.durationMinutes) * 60_000,
  );
  const roomReleaseDate = new Date(
    movieEndDate.getTime() + params.postMovieBufferMinutes * 60_000,
  );
  return {
    publicStart: vietnamTimeOnlyFormatter.format(startDate),
    movieStart: vietnamTimeOnlyFormatter.format(movieStartDate),
    movieEnd: vietnamTimeOnlyFormatter.format(movieEndDate),
    roomRelease: vietnamTimeOnlyFormatter.format(roomReleaseDate),
  };
}

/** Kiểm tra loại phòng có tương thích định dạng phim theo đúng luật BE_Cinema hay không. */
export function isRoomCompatibleWithFormat(
  room: Pick<AdminRoom, 'roomType' | 'status'>,
  format: AdminMovieFormat,
): boolean {
  // Chỉ phòng đang hoạt động mới được xếp suất chiếu.
  if (room.status !== 'ACTIVE') return false;
  // Phòng IMAX chỉ dành cho định dạng IMAX; ngược lại 2D/3D dùng các phòng không phải IMAX.
  return format === 'IMAX' ? room.roomType === 'IMAX' : room.roomType !== 'IMAX';
}

/** Đọc tham số bộ lọc suất chiếu từ URLSearchParams khớp GetShowtimesQueryDto. */
export function parseShowtimeQuery(params: URLSearchParams): ShowtimeListQuery {
  // Đọc trạng thái và chỉ giữ giá trị thuộc enum hợp lệ.
  const rawStatus = (params.get('status') ?? '').trim();
  const status = VALID_STATUSES.has(rawStatus as AdminShowtimeStatus)
    ? (rawStatus as AdminShowtimeStatus)
    : '';
  // Đọc ngày chiếu đúng khuôn dạng YYYY-MM-DD.
  const rawDate = (params.get('date') ?? '').trim();
  const date = DATE_INPUT_REGEX.test(rawDate) ? rawDate : '';
  // Đọc số trang và kích thước trang trong giới hạn BE.
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  return {
    cinemaId: parseOptionalPositiveInt(params.get('cinemaId')),
    movieId: parseOptionalPositiveInt(params.get('movieId')),
    status,
    date,
    page,
    pageSize,
  };
}

/** Chuyển bộ lọc suất chiếu thành URLSearchParams để đồng bộ URL và gửi Axios params. */
export function serializeShowtimeQuery(
  query: ShowtimeListQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  // Sao chép tham số hiện tại và xóa sạch các khóa cũ của bộ lọc suất chiếu.
  const next = new URLSearchParams(params);
  for (const key of ['cinemaId', 'movieId', 'status', 'date', 'page', 'pageSize']) {
    next.delete(key);
  }
  // Chỉ gắn các điều kiện có giá trị để URL gọn và dễ chia sẻ.
  if (query.cinemaId !== null) next.set('cinemaId', String(query.cinemaId));
  if (query.movieId !== null) next.set('movieId', String(query.movieId));
  if (query.status) next.set('status', query.status);
  if (query.date) next.set('date', query.date);
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  return next;
}

/** Chuyển bản ghi suất chiếu sang giá trị mặc định cho biểu mẫu đơn lẻ (thêm hoặc sửa). */
export function toShowtimeFormValues(
  showtime?: AdminShowtimeRecord | null,
  defaults?: { cinemaId?: number | null; movieId?: number | null; date?: string },
): ShowtimeFormValues {
  if (!showtime) {
    return {
      movieId: defaults?.movieId ? String(defaults.movieId) : '',
      cinemaId: defaults?.cinemaId ? String(defaults.cinemaId) : '',
      roomId: '',
      showDate: defaults?.date || getTodayVietnamDate(),
      showTime: '19:00',
      format: 'FORMAT_2D',
      languageVersion: '',
      preShowMinutes: String(DEFAULT_PRE_SHOW_MINUTES),
      postMovieBufferMinutes: String(DEFAULT_POST_BUFFER_MINUTES),
      status: 'SCHEDULED',
      isEarlyScreening: false,
    };
  }
  return {
    movieId: String(showtime.movieId),
    cinemaId: showtime.room?.cinemaId ? String(showtime.room.cinemaId) : '',
    roomId: String(showtime.roomId),
    showDate: extractVietnamDate(showtime.publicStartTime),
    showTime: extractVietnamTime(showtime.publicStartTime),
    format: showtime.format,
    languageVersion: showtime.languageVersion,
    preShowMinutes: String(showtime.preShowMinutes),
    postMovieBufferMinutes: String(showtime.postMovieBufferMinutes),
    status: showtime.status,
    isEarlyScreening: showtime.isEarlyScreening ?? false,
  };
}

/** Tải danh sách suất chiếu có lọc và phân trang từ GET /showtimes. */
export async function fetchAdminShowtimes(
  query: ShowtimeListQuery,
  signal: AbortSignal,
): Promise<ShowtimeListResult> {
  // Gửi đúng tham số mà GetShowtimesQueryDto hỗ trợ.
  const response = await httpClient.get<IApiResponse<AdminShowtimeRecord[]>>('/showtimes', {
    params: serializeShowtimeQuery(query),
    signal,
  });
  const showtimes = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang suất chiếu.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { showtimes, pagination: response.data.pagination };
}

/**
 * Tải toàn bộ danh mục phim để chọn trong bộ lọc và biểu mẫu suất chiếu.
 * Đọc lần lượt từng trang vì phim đang chiếu có thể được tạo trước hơn 100 phim cũ khác.
 *
 * @param signal Tín hiệu hủy request khi người dùng rời trang
 * @returns Danh sách phim rút gọn có đủ tên phim
 */
export async function fetchShowtimeMovieOptions(
  signal: AbortSignal,
): Promise<ShowtimeMovieOption[]> {
  // Mảng gom phim của tất cả các trang.
  const options: ShowtimeMovieOption[] = [];
  // Bắt đầu từ trang đầu tiên.
  let page = 1;
  // Tổng số trang, được cập nhật sau lần gọi đầu.
  let totalPages = 1;

  // Lặp cho tới khi đã đọc hết các trang.
  while (page <= totalPages) {
    // Gọi API danh sách phim cho trang hiện tại.
    const response = await httpClient.get<IApiResponse<ShowtimeMovieRecord[]>>(
      '/movies/get-all-movies',
      {
        params: { page, pageSize: MAX_PAGE_SIZE, sortBy: 'createdAt', sortOrder: 'DESC' },
        signal,
      },
    );
    // Lấy dữ liệu và chuyển về dạng lựa chọn (API trả tên phim ở trường name).
    for (const movie of unwrapApiData(response.data)) {
      options.push({
        id: movie.id,
        title: movie.name,
        durationMinutes: movie.durationMinutes,
        status: movie.status,
        screeningEndDate: movie.screeningEndDate,
      });
    }
    // Cập nhật tổng số trang theo thông tin phân trang của server.
    totalPages = response.data.pagination?.totalPages ?? page;
    // Chuyển sang trang kế tiếp.
    page += 1;
  }

  // Trả về danh sách đầy đủ.
  return options;
}

/** Tải danh mục rạp chiếu (tối đa 100 rạp) để chọn trong bộ lọc và biểu mẫu suất chiếu. */
export async function fetchShowtimeCinemaOptions(
  signal: AbortSignal,
): Promise<ShowtimeCinemaOption[]> {
  const response = await httpClient.get<IApiResponse<AdminCinema[]>>('/cinemas', {
    params: { page: 1, pageSize: MAX_PAGE_SIZE },
    signal,
  });
  const cinemas = unwrapApiData(response.data);
  return cinemas.map((cinema) => ({
    id: cinema.id,
    name: cinema.name,
    status: cinema.status,
  }));
}

/** Tải danh sách phòng chiếu của một rạp phục vụ chọn phòng khi tạo suất đơn lẻ hoặc hàng loạt. */
export async function fetchRoomsByCinemaForShowtime(
  cinemaId: number,
  signal: AbortSignal,
): Promise<AdminRoom[]> {
  const response = await httpClient.get<IApiResponse<AdminRoom[]>>(
    `/cinemas/${cinemaId}/rooms`,
    { signal },
  );
  return unwrapApiData(response.data);
}

/** Tạo một suất chiếu đơn lẻ qua POST /showtimes. */
export async function createAdminShowtime(
  values: ShowtimeFormValues,
  isConfirmed: boolean,
): Promise<AdminShowtimeRecord> {
  // Đóng gói payload đúng CreateShowtimeDto kèm giờ Việt Nam +07:00.
  const payload: CreateShowtimePayload = {
    movieId: Number(values.movieId),
    roomId: Number(values.roomId),
    publicStartTime: buildVietnamIsoDateTime(values.showDate, values.showTime),
    preShowMinutes: Number(values.preShowMinutes),
    postMovieBufferMinutes: Number(values.postMovieBufferMinutes),
    format: values.format,
    languageVersion: values.languageVersion || undefined,
    status: values.status,
    isEarlyScreening: values.isEarlyScreening,
    isConfirmed,
  };
  const response = await httpClient.post<IApiResponse<AdminShowtimeRecord>>(
    '/showtimes',
    payload,
  );
  return unwrapApiData(response.data);
}

/** Cập nhật một suất chiếu đơn lẻ qua PUT /showtimes/:id. */
export async function updateAdminShowtime(
  showtimeId: number,
  payload: UpdateShowtimePayload,
): Promise<AdminShowtimeRecord> {
  const response = await httpClient.put<IApiResponse<AdminShowtimeRecord>>(
    `/showtimes/${showtimeId}`,
    payload,
  );
  return unwrapApiData(response.data);
}

/** Xóa một suất chiếu chưa phát sinh đơn/vé qua DELETE /showtimes/:id. */
export async function deleteAdminShowtime(showtimeId: number): Promise<void> {
  await httpClient.delete<IApiResponse<null>>(`/showtimes/${showtimeId}`);
}

/** Tạo hàng loạt suất chiếu qua POST /showtimes/bulk. */
export async function bulkCreateAdminShowtimes(
  payload: BulkCreateShowtimePayload,
): Promise<BulkCreateShowtimeResult> {
  const response = await httpClient.post<IApiResponse<BulkCreateShowtimeResult>>(
    '/showtimes/bulk',
    payload,
  );
  return unwrapApiData(response.data);
}
