import type { SeatType } from '../../../core/types/seat.types';
import type { IPaginationMeta } from '../../../core/types/api.types';
import type { BadgeVariant } from '../../../shared/components/Badge';

// Trạng thái hoạt động của rạp chiếu khớp ECinemaStatus ở BE_Cinema.
export const CINEMA_STATUS_LABELS = {
  ACTIVE: 'Đang hoạt động',
  MAINTENANCE: 'Đang bảo trì',
  INACTIVE: 'Ngừng hoạt động',
} as const;

export type CinemaStatus = keyof typeof CINEMA_STATUS_LABELS;

// Trạng thái hoạt động của phòng chiếu khớp ERoomStatus ở BE_Cinema.
export const ROOM_STATUS_LABELS = {
  ACTIVE: 'Đang hoạt động',
  MAINTENANCE: 'Đang bảo trì',
  INACTIVE: 'Ngừng hoạt động',
} as const;

export type RoomStatus = keyof typeof ROOM_STATUS_LABELS;

// 4 loại phòng chiếu chuẩn khớp ERoomType ở BE_Cinema.
export const ROOM_TYPE_LABELS = {
  STANDARD: 'Phòng Thường (2D)',
  VIP: 'Phòng VIP',
  IMAX: 'Phòng IMAX',
  COUPLE: 'Phòng Ghế Đôi',
} as const;

export type RoomType = keyof typeof ROOM_TYPE_LABELS;

// Trạng thái ghế thực tế lưu trong bảng seats của PostgreSQL (ESeatStatus).
export type AdminSeatStatus = 'EMPTY' | 'MAINTENANCE';

// Kích thước sơ đồ mẫu của phòng mới, khớp với migration SeedRoomTypeConfigs của BE_Cinema.
export interface RoomTypePreset {
  rows: number;
  columns: number;
  totalSeats: number;
  isCouple: boolean;
}

export const ROOM_TYPE_PRESETS: Record<RoomType, RoomTypePreset> = {
  STANDARD: { rows: 8, columns: 10, totalSeats: 80, isCouple: false },
  VIP: { rows: 4, columns: 10, totalSeats: 40, isCouple: false },
  IMAX: { rows: 10, columns: 12, totalSeats: 120, isCouple: false },
  COUPLE: { rows: 2, columns: 10, totalSeats: 20, isCouple: true },
};

// Ánh xạ màu Badge thống nhất cho trạng thái rạp và phòng chiếu.
export const FACILITY_STATUS_BADGE: Record<CinemaStatus, BadgeVariant> = {
  ACTIVE: 'success',
  MAINTENANCE: 'warning',
  INACTIVE: 'neutral',
};

// Ánh xạ màu Badge phân biệt 4 loại phòng theo DESIGN_SYSTEM.md.
export const ROOM_TYPE_BADGE: Record<RoomType, BadgeVariant> = {
  STANDARD: 'neutral',
  VIP: 'vip',
  IMAX: 'brand',
  COUPLE: 'couple',
};

// Bản ghi rạp chiếu trả về từ GET /cinemas và GET /cinemas/:id.
export interface AdminCinema {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  email: string | null;
  // Trống với rạp chưa được nhập.
  city: string | null;
  imageUrl: string | null;
  status: CinemaStatus;
  createdAt?: string;
  updatedAt?: string;
}

// Bản ghi phòng chiếu trả về từ GET /cinemas/:cinemaId/rooms và POST/PUT rooms.
export interface AdminRoom {
  id: number;
  cinemaId: number;
  name: string;
  totalSeats: number;
  rows: number;
  columns: number;
  isCouple: boolean;
  roomType: RoomType;
  status: RoomStatus;
}

// Bản ghi ghế trả về từ GET /cinemas/rooms/:roomId/seats.
export interface AdminSeat {
  id: number;
  roomId: number;
  row: string;
  number: number;
  label: string | null;
  status: AdminSeatStatus;
  seatType: SeatType;
  // Ô trên lưới sơ đồ, đếm từ 1.
  gridRow: number;
  gridColumn: number;
}

// Tham số lọc và phân trang danh sách rạp khớp GetCinemasQueryDto của BE_Cinema.
export interface CinemaListQuery {
  name: string;
  address: string;
  phone: string;
  email: string;
  page: number;
  pageSize: number;
}

export type CinemaFilterPatch = Partial<Omit<CinemaListQuery, 'page' | 'pageSize'>>;

// Kết quả phân trang danh sách rạp từ BE_Cinema.
export interface CinemaListResult {
  cinemas: AdminCinema[];
  pagination: IPaginationMeta;
}

// Giá trị biểu mẫu thêm/sửa rạp chiếu.
export interface CinemaFormValues {
  name: string;
  address: string;
  // Dùng để khách lọc rạp theo tỉnh thành.
  city: string;
  phone: string;
  email: string;
  status: CinemaStatus;
}

// Giá trị biểu mẫu thêm/sửa phòng chiếu.
export interface RoomFormValues {
  name: string;
  roomType: RoomType;
  status: RoomStatus;
}
