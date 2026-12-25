// Mã định dạng thực tế của backend, đổi thành nhãn ngắn khi hiển thị.
export const FORMAT_LABELS = { FORMAT_2D: '2D', FORMAT_3D: '3D', IMAX: 'IMAX' };

// Hợp đồng rạp dùng chung cho lịch theo phim và danh mục rạp.
export interface PublicCinema {
  // ID từ bảng cinemas, không dùng tên rạp làm khóa.
  id: number;
  // Tên công khai.
  name: string;
  // Địa chỉ hiển thị để phân biệt chi nhánh.
  address: string;
  // Chỉ rạp đang hoạt động được chọn ở màn tra lịch.
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
}

// Phần dữ liệu quan hệ mà hai API lịch chiếu nạp khác nhau.
export interface PublicShowtime {
  // ID truyền cho bước chọn ghế, không dùng ID phim/rạp thay thế.
  id: number;
  // Giờ công khai cho khách, không dùng giờ bắt đầu nội dung sau quảng cáo.
  publicStartTime: string;
  // Một suất có đúng một định dạng do server quản lý.
  format: keyof typeof FORMAT_LABELS;
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening?: boolean;
  // Chỉ endpoint theo rạp trả thông tin phim.
  movie?: { id: number; title: string } | null;
  // Chỉ endpoint theo phim nạp room.cinema.
  room?: { id: number; name: string; cinema?: PublicCinema | null } | null;
}

// Server nhóm theo khóa YYYY-MM-DD ở múi giờ Việt Nam.
export type ShowtimeDays = Record<string, PublicShowtime[]>;
