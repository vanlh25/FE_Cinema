import type { LanguageVersion } from '../../showtimes/types/showtimes.types';
import type { IPaginationMeta } from '../../../core/types/api.types';
import type { BadgeVariant } from '../../../shared/components/Badge';
import type { CinemaStatus, RoomType } from '../../admin-cinemas/types/adminCinemas.types';

// Trạng thái suất chiếu khớp chính xác enum EShowtimeStatus của BE_Cinema.
export type AdminShowtimeStatus = 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

// Định dạng chiếu khớp chính xác enum EMovieFormat của BE_Cinema.
export type AdminMovieFormat = 'FORMAT_2D' | 'FORMAT_3D' | 'IMAX';

// Bản ghi phim rút gọn gắn kèm trong mỗi suất chiếu hoặc danh mục chọn phim.
export interface ShowtimeMovieOption {
  // Mã định danh duy nhất của phim.
  id: number;
  // Tên hiển thị của phim.
  title: string;
  // Thời lượng phim tính bằng phút để tính giờ kết thúc và trả phòng.
  durationMinutes: number;
  // Trạng thái phát hành hiện tại của phim.
  status: 'NOW_SHOWING' | 'COMING_SOON' | 'STOPPED';
  // Ngày ngừng chiếu tối đa của phim (nếu có).
  screeningEndDate?: string | null;
}

// Bản ghi rạp rút gọn gắn kèm trong phòng chiếu hoặc danh mục chọn rạp.
export interface ShowtimeCinemaOption {
  // Mã định danh duy nhất của rạp chiếu.
  id: number;
  // Tên rạp chiếu.
  name: string;
  // Trạng thái vận hành hiện tại của rạp.
  status: CinemaStatus;
}

// Bản ghi phòng chiếu gắn kèm trong mỗi suất chiếu từ GET /showtimes.
export interface ShowtimeRoomSummary {
  // Mã định danh phòng chiếu.
  id: number;
  // Mã rạp chứa phòng chiếu.
  cinemaId: number;
  // Tên phòng chiếu.
  name: string;
  // Loại phòng chiếu (STANDARD, VIP, IMAX, COUPLE).
  roomType: RoomType;
  // Trạng thái hoạt động của phòng.
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
  // Thông tin rạp cha khi BE join room.cinema.
  cinema?: ShowtimeCinemaOption;
}

// Bản ghi suất chiếu đầy đủ trả về từ GET /showtimes, POST /showtimes, PUT /showtimes/:id.
export interface AdminShowtimeRecord {
  // Mã định danh suất chiếu.
  id: number;
  // Mã phim được chiếu.
  movieId: number;
  // Mã phòng chiếu.
  roomId: number;
  // Thời điểm mở cửa đón khách (ISO timestamptz).
  publicStartTime: string;
  // Thời điểm phim bắt đầu chiếu sau phần quảng cáo đầu giờ.
  movieStartTime: string;
  // Thời điểm phim kết thúc.
  movieEndTime: string;
  // Thời điểm hoàn tất dọn phòng và sẵn sàng cho suất kế tiếp.
  roomReleaseTime: string;
  // Số phút quảng cáo/ổn định chỗ ngồi trước khi chiếu phim.
  preShowMinutes: number;
  // Số phút dọn phòng sau khi phim kết thúc.
  postMovieBufferMinutes: number;
  // Định dạng chiếu (2D, 3D, IMAX).
  format: AdminMovieFormat;
  // Phụ đề, lồng tiếng hoặc nguyên bản.
  languageVersion: LanguageVersion;
  // Trạng thái vận hành của suất chiếu.
  status: AdminShowtimeStatus;
  // Thông tin phim đi kèm từ relation movie.
  movie?: ShowtimeMovieOption;
  // Thông tin phòng và rạp đi kèm từ relation room.
  room?: ShowtimeRoomSummary;
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening?: boolean;
}

// Tham số lọc và phân trang đồng bộ URL khớp chính xác GetShowtimesQueryDto của BE_Cinema.
export interface ShowtimeListQuery {
  // Lọc theo mã rạp chiếu (null nếu xem tất cả rạp).
  cinemaId: number | null;
  // Lọc theo mã phim (null nếu xem tất cả phim).
  movieId: number | null;
  // Lọc theo trạng thái suất chiếu (rỗng nếu xem tất cả).
  status: AdminShowtimeStatus | '';
  // Lọc theo ngày chiếu định dạng YYYY-MM-DD theo múi giờ Việt Nam.
  date: string;
  // Trang hiện tại (bắt đầu từ 1).
  page: number;
  // Số suất chiếu trên mỗi trang.
  pageSize: number;
}

// Dữ liệu cập nhật một phần cho bộ lọc danh sách suất chiếu.
export type ShowtimeFilterPatch = Partial<
  Pick<ShowtimeListQuery, 'cinemaId' | 'movieId' | 'status' | 'date'>
>;

// Kết quả phân trang danh sách suất chiếu từ server.
export interface ShowtimeListResult {
  // Danh sách suất chiếu của trang hiện tại.
  showtimes: AdminShowtimeRecord[];
  // Thông tin phân trang do BE trả về.
  pagination: IPaginationMeta;
}

// Dữ liệu biểu mẫu tạo hoặc chỉnh sửa suất chiếu đơn lẻ (P6.05).
export interface ShowtimeFormValues {
  // Mã phim dạng chuỗi cho thẻ select.
  movieId: string;
  // Mã rạp dạng chuỗi để tải danh sách phòng tương ứng.
  cinemaId: string;
  // Mã phòng chiếu dạng chuỗi.
  roomId: string;
  // Ngày chiếu dạng YYYY-MM-DD theo giờ Việt Nam.
  showDate: string;
  // Giờ mở cửa dạng HH:mm theo giờ Việt Nam.
  showTime: string;
  // Định dạng chiếu của suất.
  format: AdminMovieFormat;
  // Rỗng là để hệ thống chọn theo ngôn ngữ của phim.
  languageVersion: LanguageVersion | '';
  // Số phút quảng cáo trước khi chiếu.
  preShowMinutes: string;
  // Số phút dọn phòng sau khi phim hết.
  postMovieBufferMinutes: string;
  // Trạng thái của suất chiếu.
  status: AdminShowtimeStatus;
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening: boolean;
}

// Payload gửi lên POST /showtimes khớp CreateShowtimeDto.
export interface CreateShowtimePayload {
  // Mã phim số nguyên dương.
  movieId: number;
  // Mã phòng chiếu số nguyên dương.
  roomId: number;
  // Thời điểm mở cửa chuẩn ISO kèm múi giờ +07:00.
  publicStartTime: string;
  // Số phút đầu giờ (tùy chọn).
  preShowMinutes?: number;
  // Số phút dọn phòng (tùy chọn).
  postMovieBufferMinutes?: number;
  // Định dạng chiếu.
  format: AdminMovieFormat;
  // Bỏ trống để hệ thống chọn theo ngôn ngữ của phim.
  languageVersion?: LanguageVersion;
  // Trạng thái suất chiếu.
  status?: AdminShowtimeStatus;
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening?: boolean;
  // Quản lý đồng ý mở lại phim đã ngừng chiếu.
  isConfirmed?: boolean;
}

// Payload gửi lên PUT /showtimes/:id khớp UpdateShowtimeDto (không đổi movieId/roomId).
export interface UpdateShowtimePayload {
  // Thời điểm mở cửa mới chuẩn ISO kèm múi giờ +07:00.
  publicStartTime?: string;
  // Số phút đầu giờ mới.
  preShowMinutes?: number;
  // Số phút dọn phòng mới.
  postMovieBufferMinutes?: number;
  // Định dạng chiếu mới.
  format?: AdminMovieFormat;
  // Bỏ trống để hệ thống chọn theo ngôn ngữ của phim.
  languageVersion?: LanguageVersion;
  // Trạng thái suất chiếu mới.
  status?: AdminShowtimeStatus;
  // Quản lý đã xem số vé bị ảnh hưởng và đồng ý.
  isConfirmed?: boolean;
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening?: boolean;
}

// Payload gửi lên POST /showtimes/bulk khớp BulkCreateShowtimeDto (P6.06).
export interface BulkCreateShowtimePayload {
  // Mã phim cần lên lịch hàng loạt.
  movieId: number;
  // Mã rạp chiếu áp dụng.
  cinemaId: number;
  // Mã phòng ưu tiên xếp lịch trước (không bắt buộc).
  primaryRoomId?: number;
  // Ngày bắt đầu khoảng lịch (YYYY-MM-DD).
  startDate: string;
  // Ngày kết thúc khoảng lịch (YYYY-MM-DD).
  endDate: string;
  // Danh sách khung giờ HH:mm không trùng lặp (1..20 khung).
  timeSlots: string[];
  // Số phút quảng cáo đầu giờ.
  preShowMinutes?: number;
  // Số phút dọn phòng sau khi kết thúc.
  postMovieBufferMinutes?: number;
  // Định dạng chiếu áp dụng cho toàn bộ đợt tạo.
  format: AdminMovieFormat;
  // Bỏ trống để hệ thống chọn theo ngôn ngữ của phim.
  languageVersion?: LanguageVersion;
  // Trạng thái ban đầu của các suất chiếu.
  status?: AdminShowtimeStatus;
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening?: boolean;
  // Quản lý đồng ý mở lại phim đã ngừng chiếu.
  isConfirmed?: boolean;
}

// Mục khung giờ bị bỏ qua do kẹt phòng hoặc quá hạn chiếu trong phản hồi bulkCreate.
export interface BulkShowtimeFailedSlot {
  // Chuỗi ngày giờ bị từ chối theo BE (ví dụ "2026-12-25 19:30").
  date: string;
  // Lý do chi tiết từ BE_Cinema.
  reason: string;
}

// Phản hồi hoàn chỉnh từ POST /showtimes/bulk khớp IBulkCreateShowtimeResponse.
export interface BulkCreateShowtimeResult {
  // Tổng số suất chiếu đã được lưu thành công vào PostgreSQL.
  successCount: number;
  // Tổng số khung giờ bị bỏ qua hoặc xung đột.
  failedCount: number;
  // Danh sách bản ghi suất chiếu vừa tạo thành công.
  createdShowtimes: AdminShowtimeRecord[];
  // Danh sách chi tiết các khung giờ không thể xếp phòng.
  failedSlots: BulkShowtimeFailedSlot[];
}

// Giá trị mặc định khớp hằng số DEFAULT_PRE_SHOW_MINUTES & DEFAULT_POST_BUFFER_MINUTES của BE.
export const DEFAULT_PRE_SHOW_MINUTES = 10;
export const DEFAULT_POST_BUFFER_MINUTES = 15;
// Giới hạn tạo lịch hàng loạt khớp MAX_BULK_CREATE_DAYS & MAX_BULK_TIME_SLOTS của BE.
export const MAX_BULK_CREATE_DAYS = 31;
export const MAX_BULK_TIME_SLOTS = 20;

// Nhãn tiếng Việt và màu badge chuẩn Design System cho trạng thái suất chiếu.
export const SHOWTIME_STATUS_META: Record<
  AdminShowtimeStatus,
  { label: string; variant: BadgeVariant }
> = {
  SCHEDULED: { label: 'Sắp chiếu', variant: 'info' },
  ACTIVE: { label: 'Đang chiếu', variant: 'success' },
  COMPLETED: { label: 'Đã kết thúc', variant: 'neutral' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
};

// Nhãn tiếng Việt và màu badge cho định dạng chiếu.
export const MOVIE_FORMAT_META: Record<
  AdminMovieFormat,
  { label: string; variant: BadgeVariant }
> = {
  FORMAT_2D: { label: '2D', variant: 'neutral' },
  FORMAT_3D: { label: '3D', variant: 'info' },
  IMAX: { label: 'IMAX', variant: 'vip' },
};

// Danh sách tùy chọn trạng thái suất chiếu cho bộ lọc và biểu mẫu.
export const SHOWTIME_STATUS_OPTIONS: ReadonlyArray<{
  value: AdminShowtimeStatus;
  label: string;
}> = [
  { value: 'SCHEDULED', label: 'Sắp chiếu' },
  { value: 'ACTIVE', label: 'Đang chiếu' },
  { value: 'COMPLETED', label: 'Đã kết thúc' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

// Danh sách tùy chọn định dạng chiếu.
export const MOVIE_FORMAT_OPTIONS: ReadonlyArray<{
  value: AdminMovieFormat;
  label: string;
}> = [
  { value: 'FORMAT_2D', label: '2D Tiêu chuẩn' },
  { value: 'FORMAT_3D', label: '3D' },
  { value: 'IMAX', label: 'IMAX' },
];
