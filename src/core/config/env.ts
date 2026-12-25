// Đường dẫn mặc định của Backend REST API khi biến môi trường chưa được khai báo
const DEFAULT_API_URL = 'http://localhost:3000';
// Đường dẫn mặc định gốc WebSocket khi biến môi trường chưa được khai báo
const DEFAULT_SOCKET_ORIGIN = 'http://localhost:3000';

/**
 * Chuẩn hóa chuỗi URL bỏ dấu gạch chéo dư ở cuối để ghép path không bị trùng '//'.
 *
 * @param rawUrl Chuỗi URL thô đọc từ biến môi trường Vite
 * @returns Chuỗi URL đã cắt gọn khoảng trắng và dấu '/' cuối chuỗi
 */
function normalizeBaseUrl(rawUrl: string): string {
  // Cắt khoảng trắng hai đầu và xóa mọi dấu gạch chéo lặp lại ở cuối chuỗi
  return rawUrl.trim().replace(/\/+$/, '');
}

/**
 * Suy dẫn origin gốc cho Socket.IO từ VITE_SOCKET_URL (ví dụ ws://localhost:3000/seat -> http://localhost:3000)
 * để dùng chung ổn định cho cả 2 namespace /seat và /notification.
 *
 * @param rawSocketUrl Giá trị VITE_SOCKET_URL trong file .env
 * @param fallbackApiUrl Giá trị API URL dự phòng nếu VITE_SOCKET_URL trống
 * @returns Chuỗi origin chuẩn để nối thêm namespace Socket.IO
 */
function deriveSocketOrigin(
  rawSocketUrl: string | undefined,
  fallbackApiUrl: string,
): string {
  // Chọn giá trị đầu vào ưu tiên VITE_SOCKET_URL, nếu không có thì rơi về API URL
  const candidate = rawSocketUrl?.trim() || fallbackApiUrl || DEFAULT_SOCKET_ORIGIN;
  // Đổi giao thức ws/wss sang http/https vì socket.io-client khởi tạo handshake qua HTTP(S)
  const normalizedProtocol = candidate
    .replace(/^wss:\/\//i, 'https://')
    .replace(/^ws:\/\//i, 'http://');
  try {
    // Dùng đối tượng URL chuẩn trình duyệt để trích xuất chính xác phần origin (protocol + host + port)
    const parsedUrl = new URL(normalizedProtocol);
    // Trả về origin sạch không kèm path /seat cũ
    return parsedUrl.origin;
  } catch {
    // Dự phòng cắt bỏ hậu tố /seat nếu chuỗi đầu vào không parse được bằng URL
    return normalizeBaseUrl(normalizedProtocol).replace(/\/seat$/i, '');
  }
}

// Đọc và chuẩn hóa URL Backend REST API từ biến môi trường Vite
const apiBaseUrl = normalizeBaseUrl(
  import.meta.env.VITE_API_URL || DEFAULT_API_URL,
);
// Tính sẵn origin chuẩn cho toàn bộ kết nối Socket.IO
const socketOrigin = deriveSocketOrigin(
  import.meta.env.VITE_SOCKET_URL,
  apiBaseUrl,
);

// Tập cấu hình môi trường bất biến dùng chung toàn ứng dụng Frontend
export const appEnv = {
  // Địa chỉ gốc gọi REST API tới BE_Cinema
  apiBaseUrl,
  // Địa chỉ gốc kết nối WebSocket Socket.IO
  socketOrigin,
  // Mã ứng dụng Google, trống thì ẩn nút đăng nhập Google
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '',
  // Đường dẫn đầy đủ của namespace đồng bộ sơ đồ ghế realtime (/seat)
  seatSocketUrl: `${socketOrigin}/seat`,
  // Đường dẫn đầy đủ của namespace nhận thông báo realtime (/notification)
  notificationSocketUrl: `${socketOrigin}/notification`,
} as const;
