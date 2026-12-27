import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { useAuth } from '../auth/useAuth';
import type { INotificationEvent } from '../types/notification.types';

// Tham số đầu vào cho hook lắng nghe thông báo cá nhân realtime từ namespace /notification
interface IUseNotificationSocketOptions {
  // Cờ cho phép bật hoặc tạm tắt kết nối theo ngữ cảnh màn hình
  isEnabled?: boolean;
  // Callback xử lý mỗi khi có thông báo mới đẩy xuống từ BE_Cinema
  onNotification: (notification: INotificationEvent) => void;
  // Đồng bộ sau khi server đã xác thực và đưa socket vào room.
  onJoined?: () => void;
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
  onJoined,
}: IUseNotificationSocketOptions): IUseNotificationSocketResult {
  // Lấy thông tin người dùng hiện tại từ AuthContext để biết thời điểm đăng nhập / đăng xuất
  const { user, isAuthenticated, refreshSession } = useAuth();
  // Tên và số điện thoại thay đổi không làm ngắt kết nối của tài khoản hiện tại.
  const userId = user?.id;
  // Lưu trạng thái kết nối hiện tại của socket thông báo
  const [isConnected, setIsConnected] = useState<boolean>(false);
  // Giữ tham chiếu mới nhất tới callback onNotification nhằm tránh reconnect không cần thiết
  const onNotificationRef = useRef(onNotification);
  const onJoinedRef = useRef(onJoined);

  // Cập nhật tham chiếu callback mới nhất mỗi khi hàm onNotification thay đổi
  useEffect(() => {
    onNotificationRef.current = onNotification;
    onJoinedRef.current = onJoined;
  }, [onNotification, onJoined]);

  // Thiết lập và dọn dẹp kết nối WebSocket mỗi khi trạng thái đăng nhập hoặc user.id thay đổi
  useEffect(() => {
    // Không mở kết nối khi hook bị tắt hoặc người dùng chưa đăng nhập
    if (!isEnabled || !isAuthenticated || !userId) {
      setIsConnected(false);
      return;
    }

    // Server tự join sau khi JWT đã được xác minh; chỉ coi ACK đúng user là sẵn sàng.
    let socket: Socket | null = null;
    let disposed = false;
    let hasRefreshed = false;
    const handleJoined = (payload: { userId: number }): void => {
      if (disposed || payload?.userId !== userId) return;
      setIsConnected(true);
      hasRefreshed = false;
      onJoinedRef.current?.();
    };

    // Socket.IO không tự reconnect sau khi server chủ động ngắt kết nối do token cũ.
    const handleDisconnect = (reason: string): void => {
      setIsConnected(false);
      if (reason !== 'io server disconnect' || hasRefreshed || disposed) return;
      hasRefreshed = true;
      void refreshSession().then((refreshed) => {
        // Không hồi sinh kết nối sau logout hoặc chuyển tài khoản.
        if (!disposed && refreshed?.id === userId) socket?.connect();
      }).catch(() => undefined);
    };

    // Khi có thông báo mới đẩy xuống: gọi callback mới nhất để cập nhật badge / danh sách thông báo
    const handleNewNotification = (payload: INotificationEvent): void => {
      if (!disposed && payload?.userId === userId) onNotificationRef.current(payload);
    };

    // Tải thư viện socket sau đăng nhập; khách vãng lai không cần tải chunk này.
    void import('./socketClient').then(({ createNotificationSocket }) => {
      if (disposed) return;
      socket = createNotificationSocket();
      if (!socket) return;
      socket.on('joined', handleJoined);
      socket.on('disconnect', handleDisconnect);
      socket.on('new-notification', handleNewNotification);
      socket.connect();
    }).catch(() => {
      // Khi chunk/socket không tải được, badge còn dùng REST định kỳ.
      if (!disposed) setIsConnected(false);
    });

    // Cleanup bắt buộc khi unmount hoặc đăng xuất: rời kênh, hủy toàn bộ listener và ngắt socket
    return () => {
      disposed = true;
      if (socket?.connected) {
        socket.emit('leave-notification');
      }
      socket?.off('joined', handleJoined);
      socket?.off('disconnect', handleDisconnect);
      socket?.off('new-notification', handleNewNotification);
      socket?.disconnect();
      setIsConnected(false);
    };
  }, [isEnabled, isAuthenticated, userId, refreshSession]);

  // Trả về trạng thái kết nối hiện tại
  return { isConnected };
}
