// 3 nhóm hạng ghế vật lý trong phòng chiếu (Thường, VIP, Ghế đôi Sweetbox)
export enum ESeatCategory {
  // Ghế tiêu chuẩn hàng phổ thông
  STANDARD = 'STANDARD',
  // Ghế VIP vị trí trung tâm màn hình
  VIP = 'VIP',
  // Ghế đôi Sweetbox chiều rộng gấp đôi
  COUPLE = 'COUPLE',
}

// 7 trạng thái hiển thị semantic chuẩn trên Sơ đồ ghế rạp chiếu phim
export enum ESeatDisplayState {
  // Ghế Thường còn trống, có thể bấm chọn
  STANDARD = 'STANDARD',
  // Ghế VIP còn trống, có thể bấm chọn
  VIP = 'VIP',
  // Ghế Đôi / Sweetbox còn trống, có thể bấm chọn
  COUPLE = 'COUPLE',
  // Ghế đang được chính người dùng hiện tại chọn
  SELECTED = 'SELECTED',
  // Ghế đang bị người khác giữ tạm thời qua Redis lock
  HELD = 'HELD',
  // Ghế đã được thanh toán xuất vé, không thể tương tác
  SOLD = 'SOLD',
  // Ghế đang bảo trì, tách riêng với ghế đã bán để tránh nhầm lẫn
  MAINTENANCE = 'MAINTENANCE',
}

// Payload sự kiện 'seat-update' nhận về từ Socket.IO namespace /seat của BE_Cinema
export interface ISeatUpdateEvent {
  // Mã suất chiếu đang có biến động trạng thái ghế
  showtimeId: number;
  // Danh sách ID các ghế đang bị giữ tạm trong Redis
  heldSeatIds: number[];
  // Danh sách ID các ghế đã đặt mua thành công
  bookedSeatIds: number[];
  // Tập hợp gộp toàn bộ ID ghế không còn trống
  allUnavailableSeatIds: number[];
}

// Loại ghế máy chủ trả về, trùng giá trị với ESeatCategory
export type SeatType = `${ESeatCategory}`;

// Tên loại ghế hiện cho người dùng
export const SEAT_TYPE_LABELS: Record<SeatType, string> = {
  STANDARD: 'Ghế thường',
  VIP: 'Ghế VIP',
  COUPLE: 'Ghế đôi',
};

// Đối tượng của từng vé, quyết định mức giảm và việc kiểm tra giấy tờ
export type AudienceType = 'ADULT' | 'STUDENT' | 'CHILD';

// Tên loại vé hiện cho người dùng
export const AUDIENCE_LABELS: Record<AudienceType, string> = {
  ADULT: 'Người lớn',
  STUDENT: 'Học sinh, sinh viên',
  CHILD: 'Trẻ em',
};
