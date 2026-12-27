import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from '../auth/tokenStore';
import { appEnv } from '../config/env';

// Số lần thử kết nối lại tối đa khi đường truyền WebSocket tạm gián đoạn
const SOCKET_RECONNECTION_ATTEMPTS = 5;
// Độ trễ khởi điểm giữa các lần thử kết nối lại (1 giây)
const SOCKET_RECONNECTION_DELAY_MS = 1_000;

/**
 * Tạo kết nối Socket.IO chuẩn hóa cho một namespace cụ thể của BE_Cinema (/seat hoặc /notification).
 * Tự động đính kèm Access Token trong handshake.auth.token nếu người dùng đã đăng nhập.
 *
 * @param namespaceUrl Đường dẫn đầy đủ tới namespace (appEnv.seatSocketUrl hoặc appEnv.notificationSocketUrl)
 * @returns Instance Socket chưa tự động nối (autoConnect: false) để custom hook chủ động quản lý vòng đời
 */
function createNamespaceSocket(namespaceUrl: string): Socket {
  // Lấy Access Token hiện hành trong RAM (có thể là null với khách vãng lai ở /seat)
  // Khởi tạo socket với cấu hình transports ưu tiên WebSocket và truyền cookie/token chuẩn CORS
  return io(namespaceUrl, {
    // Tắt tự động kết nối ngay khi khởi tạo để hook kiểm soát chặt thời điểm connect và cleanup
    autoConnect: false,
    // Gửi kèm thông tin phiên CORS phù hợp với cấu hình credentials: true ở BE_Cinema
    withCredentials: true,
    // Ưu tiên WebSocket trực tiếp, dự phòng polling nếu mạng hạn chế
    transports: ['websocket', 'polling'],
    // Bật tự động kết nối lại có giới hạn khi mất mạng thoáng qua
    reconnection: true,
    // Giới hạn số lần thử lại tránh spam server
    reconnectionAttempts: SOCKET_RECONNECTION_ATTEMPTS,
    // Độ trễ giãn cách giữa các lần reconnect
    reconnectionDelay: SOCKET_RECONNECTION_DELAY_MS,
    // Truyền JWT Access Token qua handshake.auth.token theo chuẩn extractSocketAccessToken của BE_Cinema
    auth: (authenticate) => {
      // Đọc lại Access Token khi reconnect, không giữ token đã bị refresh thay thế.
      const accessToken = getAccessToken();
      authenticate(accessToken ? { token: accessToken } : {});
    },
  });
}

/**
 * Tạo kết nối Socket.IO tới namespace /seat đồng bộ sơ đồ ghế realtime.
 * Khách vãng lai có thể xem sơ đồ ghế chỉ đọc; người dùng đã đăng nhập sẽ được xác thực JWT.
 *
 * @returns Instance Socket trỏ tới namespace /seat
 */
export function createSeatSocket(): Socket {
  // Dùng hàm khởi tạo chung với đường dẫn namespace /seat
  return createNamespaceSocket(appEnv.seatSocketUrl);
}

/**
 * Tạo kết nối Socket.IO tới namespace /notification nhận thông báo cá nhân realtime.
 * Namespace này ở BE_Cinema bắt buộc có JWT hợp lệ, nên chỉ khởi tạo khi đã có Access Token.
 *
 * @returns Instance Socket trỏ tới namespace /notification hoặc null nếu chưa đăng nhập
 */
export function createNotificationSocket(): Socket | null {
  // Kiểm tra bắt buộc có Access Token trước khi tạo kết nối tới kênh thông báo riêng tư
  if (!getAccessToken()) {
    return null;
  }
  // Trả về instance Socket trỏ tới namespace /notification
  return createNamespaceSocket(appEnv.notificationSocketUrl);
}
