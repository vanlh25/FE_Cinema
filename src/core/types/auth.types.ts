// Vai trò người dùng trong hệ thống — khớp tuyệt đối với EUserRole ở BE_Cinema
export enum EUserRole {
  // Quản trị viên toàn hệ thống (Dashboard, danh mục, giá vé, người dùng)
  ADMIN = 'ADMIN',
  // Nhân viên rạp chiếu phim (Soát vé QR & Bán vé tại quầy POS)
  STAFF = 'STAFF',
  // Khách hàng mua vé trực tuyến
  CUSTOMER = 'CUSTOMER',
}

// Trạng thái tài khoản người dùng — khớp tuyệt đối với EUserStatus ở BE_Cinema
export enum EUserStatus {
  // Tài khoản đang hoạt động bình thường
  ACTIVE = 'ACTIVE',
  // Tài khoản đã bị quản trị viên khóa quyền truy cập
  BLOCKED = 'BLOCKED',
}

// Thông tin người dùng công khai trả về sau khi đăng nhập hoặc làm mới phiên
export interface IAuthUser {
  // Khóa chính định danh người dùng trong PostgreSQL
  id: number;
  // Địa chỉ email đăng nhập đã chuẩn hóa chữ thường
  email: string;
  // Họ và tên hiển thị của người dùng
  fullName: string;
  // Vai trò phân quyền điều hướng giao diện Public / Staff / Admin
  role: EUserRole;
  // Số điện thoại liên hệ (có thể trống nếu chưa cập nhật)
  phone: string | null;
  // Trạng thái hoạt động hiện tại của tài khoản
  status: EUserStatus;
  // Số điểm tích lũy thành viên hiện có
  loyaltyPoints: number;
  // Rạp nhân viên phụ trách, khách hàng và quản trị viên để trống
  cinemaId?: number | null;
}

// Dữ liệu phiên xác thực trả về từ POST /auth/login, /auth/register và /auth/refresh
export interface IAuthSessionPayload {
  // JWT Access Token thời hạn ngắn (15 phút), chỉ lưu trong RAM của ứng dụng
  accessToken: string;
  // Thông tin hồ sơ người dùng gắn với phiên hiện tại
  user: IAuthUser;
}
