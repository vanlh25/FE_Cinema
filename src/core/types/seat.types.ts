// 3 nhóm hạng ghế vật lý trong phòng chiếu (Thường, VIP, Ghế đôi Sweetbox)
export enum ESeatCategory {
  // Ghế tiêu chuẩn hàng phổ thông
  STANDARD = 'STANDARD',
  // Ghế VIP vị trí trung tâm màn hình
  VIP = 'VIP',
  // Ghế đôi Sweetbox chiều rộng gấp đôi
  COUPLE = 'COUPLE',
}

// 6 trạng thái hiển thị semantic chuẩn trên Sơ đồ ghế rạp chiếu phim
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

// Payload thông báo realtime nhận về từ sự kiện 'new-notification' ở namespace /notification
export interface INotificationEvent {
  // Mã thông báo trong PostgreSQL
  id: number;
  // Tiêu đề ngắn gọn của thông báo
  title: string;
  // Nội dung chi tiết thông báo
  message: string;
  // Loại thông báo (xác nhận vé, khuyến mãi, hệ thống...)
  type: string;
  // Cờ đánh dấu người dùng đã đọc hay chưa
  isRead: boolean;
  // Thời điểm tạo thông báo định dạng ISO
  createdAt: string;
}
