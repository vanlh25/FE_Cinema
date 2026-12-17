// Siêu dữ liệu phân trang khớp tuyệt đối với IPaginationMeta của BE_Cinema
export interface IPaginationMeta {
  // Trang hiện tại (bắt đầu từ 1)
  page: number;
  // Số bản ghi trên mỗi trang
  pageSize: number;
  // Tổng số bản ghi tìm thấy trong PostgreSQL
  totalItems: number;
  // Tổng số trang tính từ totalItems / pageSize
  totalPages: number;
}

// Cấu trúc phản hồi thành công chuẩn ApiResponse<T> từ mọi Controller của BE_Cinema
export interface IApiResponse<T> {
  // Cờ xác nhận thao tác thành công
  success: boolean;
  // Thông điệp mô tả kết quả thân thiện từ Backend
  message?: string;
  // Dữ liệu nghiệp vụ chính trả về cho giao diện
  data?: T;
  // Thông tin phân trang đính kèm cho các API danh sách
  pagination?: IPaginationMeta;
}

// Chi tiết lỗi nghiệp vụ nằm trong trường error khi BE_Cinema ném CustomException
export interface IApiErrorDetail {
  // Mã lỗi chuẩn hóa (ví dụ: VALIDATION_ERROR, UNAUTHORIZED, SEAT_ALREADY_HELD...)
  code: string;
  // Thông điệp lỗi tiếng Việt an toàn để hiển thị trực tiếp lên UI
  message: string;
}

// Cấu trúc JSON phản hồi khi request thất bại do HttpExceptionFilter của BE_Cinema trả về
export interface IApiErrorResponse {
  // Cờ luôn là false khi có lỗi
  success: false;
  // Đối tượng chứa mã lỗi và thông điệp lỗi chi tiết
  error: IApiErrorDetail;
}

/**
 * Lớp lỗi chuẩn hóa dùng xuyên suốt Frontend để mọi hook và component đọc được
 * đồng nhất mã HTTP status, mã lỗi nghiệp vụ (code) và thông điệp (message).
 */
export class AppApiError extends Error {
  // Mã trạng thái HTTP (ví dụ 400, 401, 403, 404, 409, 500; 0 nếu mất mạng)
  readonly status: number;
  // Mã lỗi nghiệp vụ từ Backend hoặc NETWORK_ERROR / UNKNOWN_ERROR
  readonly code: string;

  /**
   * Khởi tạo đối tượng lỗi API đã được chuẩn hóa từ phản hồi Axios.
   *
   * @param message Thông điệp lỗi tiếng Việt thân thiện cho người dùng
   * @param status Mã HTTP status từ phản hồi
   * @param code Mã lỗi nghiệp vụ định danh loại lỗi
   */
  constructor(message: string, status: number, code: string) {
    // Gọi constructor lớp Error gốc để gán message và stack trace chuẩn
    super(message);
    // Đặt tên lớp lỗi giúp dễ nhận diện khi kiểm tra bằng instanceof hoặc log lỗi
    this.name = 'AppApiError';
    // Lưu mã HTTP status của phản hồi thất bại
    this.status = status;
    // Lưu mã lỗi nghiệp vụ để UI xử lý nhánh đặc thù nếu cần
    this.code = code;
  }
}
