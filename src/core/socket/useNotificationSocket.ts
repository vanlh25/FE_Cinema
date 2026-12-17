import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import type { INotificationEvent } from '../types/seat.types';
import { createNotificationSocket } from './socketClient';

// Tham số đầu vào cho hook lắng nghe thông báo cá nhân realtime từ namespace /notification
interface IUseNotificationSocketOptions {
  // Cờ cho phép bật hoặc tạm tắt kết nối theo ngữ cảnh màn hình
  isEnabled?: boolean;
  // Callback xử lý mỗi khi có thông báo mới đẩy xuống từ BE_Cinema
  onNotification: (notification: INotificationEvent) => void;
}

// Kết quả trạng thái kết nối trả về cho UI
interface IUseNotificationSocketResult {
  // Cờ báo kênh thông báo realtime đang kết nối hay không
  isConnected: boolean;
}

/**
 * Custom hook quản lý kết nối Socket.IO tới namespace /notification cho tài khoản đang đăng nhập.
 * Chỉ mở kết nối khi đã xác thực JWT và tự động dọn sạch listener + ngắt kết nối khi đăng xuất hoặc unmount.
 *
 * @param options Chứa cờ isEnabled và hàm callback onNotification
 * @returns Trạng thái kết nối isConnected của kênh thông báo
 */
export function useNotificationSocket({
  isEnabled = true,
  onNotification,
}: IUseNotificationSocketOptions): IUseNotificationSocketResult {
  // Lấy thông tin người dùng hiện tại từ AuthContext để biết thời điểm đăng nhập / đăng xuất
  const { user, isAuthenticated } = useAuth();
  // Lưu trạng thái kết nối hiện tại của socket thông báo
  const [isConnected, setIsConnected] = useState<boolean>(false);
  // Giữ tham chiếu mới nhất tới callback onNotification nhằm tránh reconnect không cần thiết
  const onNotificationRef = useRef(onNotification);

  // Cập nhật tham chiếu callback mới nhất mỗi khi hàm onNotification thay đổi
  useEffect(() => {
    onNotificationRef.current = onNotification;
  }, [onNotification]);

  // Thiết lập và dọn dẹp kết nối WebSocket mỗi khi trạng thái đăng nhập hoặc user.id thay đổi
  useEffect(() => {
    // Không mở kết nối khi hook bị tắt hoặc người dùng chưa đăng nhập
    if (!isEnabled || !isAuthenticated || !user) {
      setIsConnected(false);
      return;
    }

    // Khởi tạo socket tới namespace /notification kèm JWT Access Token
    const socket = createNotificationSocket();
    // Dừng an toàn nếu chưa có Access Token hợp lệ trong RAM
    if (!socket) {
      setIsConnected(false);
      return;
    }

    // Khi nối thành công: gửi lệnh join-notification (BE tự lấy userId từ JWT chống IDOR)
    const handleConnect = (): void => {
      setIsConnected(true);
      socket.emit('join-notification');
    };

    // Khi mất kết nối: đặt lại trạng thái kết nối về false
    const handleDisconnect = (): void => {
      setIsConnected(false);
    };

    // Khi có thông báo mới đẩy xuống: gọi callback mới nhất để cập nhật badge / danh sách thông báo
    const handleNewNotification = (payload: INotificationEvent): void => {
      onNotificationRef.current(payload);
    };

    // Đăng ký đầy đủ các sự kiện trước khi gọi connect
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('new-notification', handleNewNotification);
    // Mở kết nối WebSocket
    socket.connect();

    // Cleanup bắt buộc khi unmount hoặc đăng xuất: rời kênh, hủy toàn bộ listener và ngắt socket
    return () => {
      if (socket.connected) {
        socket.emit('leave-notification');
      }
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('new-notification', handleNewNotification);
      socket.disconnect();
      setIsConnected(false);
    };
  }, [isEnabled, isAuthenticated, user]);

  // Trả về trạng thái kết nối hiện tại
  return { isConnected };
}
