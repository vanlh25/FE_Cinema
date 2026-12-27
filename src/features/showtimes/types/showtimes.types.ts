import type { AgeRating } from '../../../shared/utils/ageRating';

// Mã định dạng thực tế của backend, đổi thành nhãn ngắn khi hiển thị.
export const FORMAT_LABELS = { FORMAT_2D: '2D', FORMAT_3D: '3D', IMAX: 'IMAX' };

// Cách khách nghe hiểu phim ở từng suất.
export const LANGUAGE_LABELS = { SUBTITLED: 'Phụ đề Việt', DUBBED: 'Lồng tiếng Việt', ORIGINAL: 'Tiếng Việt' };
export type LanguageVersion = keyof typeof LANGUAGE_LABELS;

// Hợp đồng rạp dùng chung cho lịch theo phim và danh mục rạp.
export interface PublicCinema {
  // ID từ bảng cinemas, không dùng tên rạp làm khóa.
  id: number;
  // Tên công khai.
  name: string;
  // Địa chỉ hiển thị để phân biệt chi nhánh.
  address: string;
  // Tỉnh thành để gom nhóm, trống khi quản lý chưa nhập.
  city?: string | null;
  // Liên hệ của từng rạp.
  phone?: string | null;
  email?: string | null;
  // Chỉ rạp đang hoạt động được chọn ở màn tra lịch.
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
}

// Phần dữ liệu quan hệ mà hai API lịch chiếu nạp khác nhau.
export interface PublicShowtime {
  // ID truyền cho bước chọn ghế, không dùng ID phim/rạp thay thế.
  id: number;
  // Giờ công khai cho khách, không dùng giờ bắt đầu nội dung sau quảng cáo.
  publicStartTime: string;
  // Giờ phim kết thúc, không tính thời gian dọn phòng.
  movieEndTime: string;
  // Giá người lớn của ghế rẻ nhất, trống khi rạp chưa công bố.
  price: number | null;
  // Giá người lớn của ghế đắt nhất, dùng để biết phòng có nhiều mức giá.
  maxPrice?: number | null;
  // Số ghế còn mua được lúc tải lịch.
  seatsLeft: number;
  // Phụ đề, lồng tiếng hoặc nguyên bản.
  languageVersion: LanguageVersion;
  // Một suất có đúng một định dạng do server quản lý.
  format: keyof typeof FORMAT_LABELS;
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening?: boolean;
  // Chỉ endpoint theo rạp trả thông tin phim.
  movie?: {
    id: number;
    title: string;
    posterUrl?: string | null;
    ageRating?: AgeRating | null;
    durationMinutes?: number | null;
    genre?: string | null;
  } | null;
  // Chỉ endpoint theo phim nạp room.cinema.
  room?: { id: number; name: string; cinema?: PublicCinema | null } | null;
}

// Server nhóm theo khóa YYYY-MM-DD ở múi giờ Việt Nam.
export type ShowtimeDays = Record<string, PublicShowtime[]>;
