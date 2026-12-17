// Khóa cờ nhẹ lưu trong localStorage chỉ báo hiệu trình duyệt từng có phiên đăng nhập (không chứa token nhạy cảm)
const SESSION_HINT_STORAGE_KEY = 'cinema_has_session';

// Kiểu hàm callback được thông báo khi phiên đăng nhập bị hết hạn hoàn toàn
type SessionExpiredListener = () => void;

// Lưu JWT Access Token duy nhất trong bộ nhớ RAM (chống XSS đánh cắp từ localStorage)
let inMemoryAccessToken: string | null = null;
// Tập các listener đăng ký nhận sự kiện phiên bị hết hạn hoặc thu hồi
const sessionExpiredListeners = new Set<SessionExpiredListener>();

/**
 * Lấy JWT Access Token hiện tại đang nằm trong bộ nhớ RAM.
 *
 * @returns Chuỗi Access Token hoặc null nếu chưa đăng nhập
 */
export function getAccessToken(): string | null {
  // Trả trực tiếp biến cục bộ trong module mà không đọc ổ đĩa
  return inMemoryAccessToken;
}

/**
 * Cập nhật Access Token trong RAM và đồng bộ cờ gợi ý phiên đăng nhập.
 *
 * @param token Chuỗi Access Token mới hoặc null khi xóa phiên
 */
export function setAccessToken(token: string | null): void {
  // Cập nhật token mới nhất trong RAM
  inMemoryAccessToken = token;
  // Đồng bộ cờ nhẹ cho biết có nên gọi /auth/refresh khi reload trang hay không
  setSessionHint(Boolean(token));
}

/**
 * Xóa trắng Access Token trong RAM và gỡ cờ gợi ý phiên.
 */
export function clearAccessToken(): void {
  // Xóa biến token trong RAM
  inMemoryAccessToken = null;
  // Xóa cờ gợi ý phiên để lần mở trang sau không gọi thừa /auth/refresh
  setSessionHint(false);
}

/**
 * Kiểm tra xem trình duyệt có cờ đánh dấu từng đăng nhập trước khi reload hay không.
 *
 * @returns true nếu có khả năng vẫn còn Refresh Token Cookie hợp lệ
 */
export function hasSessionHint(): boolean {
  // Bọc try/catch đề phòng môi trường chặn truy cập localStorage (chế độ ẩn danh nghiêm ngặt)
  try {
    // Đọc cờ so sánh với giá trị '1'
    return window.localStorage.getItem(SESSION_HINT_STORAGE_KEY) === '1';
  } catch {
    // Trả về false an toàn nếu không truy cập được storage
    return false;
  }
}

/**
 * Ghi hoặc xóa cờ gợi ý phiên đăng nhập trong localStorage (tuyệt đối không lưu token bí mật).
 *
 * @param isActive true để bật cờ khi đăng nhập thành công, false để xóa cờ khi đăng xuất/401
 */
export function setSessionHint(isActive: boolean): void {
  // Bọc try/catch tránh lỗi runtime khi storage bị khóa
  try {
    // Nếu đang có phiên thì ghi cờ '1'
    if (isActive) {
      window.localStorage.setItem(SESSION_HINT_STORAGE_KEY, '1');
      return;
    }
    // Ngược lại xóa sạch cờ để khách vãng lai không bị gọi refresh thừa
    window.localStorage.removeItem(SESSION_HINT_STORAGE_KEY);
  } catch {
    // Bỏ qua trong im lặng nếu trình duyệt hạn chế storage
  }
}

/**
 * Đăng ký lắng nghe sự kiện khi phiên đăng nhập hết hạn không thể làm mới được nữa.
 *
 * @param listener Hàm xử lý dọn state người dùng (thường do AuthContext đăng ký)
 * @returns Hàm hủy đăng ký để gọi trong cleanup của useEffect
 */
export function subscribeSessionExpired(
  listener: SessionExpiredListener,
): () => void {
  // Thêm listener vào tập Set để tránh đăng ký trùng lặp
  sessionExpiredListeners.add(listener);
  // Trả về hàm cleanup gỡ listener khi component unmount
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

/**
 * Phát tín hiệu phiên hết hạn tới mọi subscriber sau khi refresh token thất bại.
 */
export function notifySessionExpired(): void {
  // Dọn sạch token trong RAM và cờ gợi ý phiên trước khi thông báo
  clearAccessToken();
  // Gọi tuần tự từng listener đã đăng ký
  sessionExpiredListeners.forEach((listener) => {
    listener();
  });
}
