import { useEffect, useRef, useState } from 'react';
import type { ISeatUpdateEvent } from '../types/seat.types';
import { createSeatSocket } from './socketClient';

// Tham số đầu vào cho hook lắng nghe trạng thái ghế realtime của một suất chiếu
interface IUseSeatSocketOptions {
  // ID suất chiếu cần tham gia phòng WebSocket (null/undefined nếu chưa chọn suất chiếu)
  showtimeId: number | null | undefined;
  // Cờ bật/tắt kết nối (hữu ích khi màn hình đang đóng hoặc ở chế độ preview tĩnh)
  isEnabled?: boolean;
  // Callback nhận danh sách ghế bị giữ / đã bán mới nhất từ BE_Cinema
  onSeatUpdate: (event: ISeatUpdateEvent) => void;
  // Snapshot được nạp lại sau khi server xác nhận đã join room, kể cả reconnect.
  onJoined?: () => void;
}

// Kết quả trạng thái kết nối mà hook trả về cho UI hiển thị chỉ báo kết nối
interface IUseSeatSocketResult {
  // Cờ cho biết kết nối WebSocket tới /seat đang hoạt động ổn định hay không
  isConnected: boolean;
}

/**
 * Custom hook quản lý trọn vòng đời kết nối Socket.IO tới namespace /seat cho một suất chiếu.
 * Tự động join-showtime khi kết nối, cập nhật realtime qua seat-update và leave + disconnect sạch khi unmount.
 *
 * @param options Chứa showtimeId, cờ isEnabled và hàm callback onSeatUpdate
 * @returns Trạng thái isConnected hiện tại của kênh sơ đồ ghế
 */
export function useSeatSocket({
  showtimeId,
  isEnabled = true,
  onSeatUpdate,
  onJoined,
}: IUseSeatSocketOptions): IUseSeatSocketResult {
  // Lưu trạng thái kết nối hiện tại để UI có thể hiển thị cảnh báo khi mất kết nối
  const [isConnected, setIsConnected] = useState<boolean>(false);
  // Giữ tham chiếu mới nhất tới callback onSeatUpdate nhằm tránh reconnect mỗi lần component cha re-render
  const onSeatUpdateRef = useRef(onSeatUpdate);
  const onJoinedRef = useRef(onJoined);

  // Đồng bộ tham chiếu callback mới nhất mỗi khi hàm onSeatUpdate thay đổi
  useEffect(() => {
    onSeatUpdateRef.current = onSeatUpdate;
    onJoinedRef.current = onJoined;
  }, [onSeatUpdate, onJoined]);

  // Quản lý kết nối Socket.IO theo showtimeId và cờ kích hoạt isEnabled
  useEffect(() => {
    // Dừng sớm nếu hook bị tắt hoặc showtimeId chưa hợp lệ
    if (!isEnabled || !showtimeId || showtimeId <= 0) {
      setIsConnected(false);
      return;
    }

    // Khởi tạo socket riêng cho phiên theo dõi suất chiếu hiện tại
    const socket = createSeatSocket();

    // Xử lý khi kết nối thành công hoặc tự nối lại sau mất mạng: gửi lệnh join-showtime ngay
    const handleConnect = (): void => {
      socket.emit('join-showtime', { showtimeId });
    };

    // "connect" chỉ là kết nối transport, chưa bảo đảm đã vào đúng room.
    const handleJoined = (payload: { showtimeId: number }) => {
      if (payload.showtimeId !== showtimeId) return;
      setIsConnected(true);
      onJoinedRef.current?.();
    };

    // Xử lý khi mất kết nối: cập nhật trạng thái để UI biết
    const handleDisconnect = (): void => {
      setIsConnected(false);
    };

    // Xử lý sự kiện 'seat-update' do SeatGateway phát xuống đúng room của suất chiếu
    const handleSeatUpdate = (payload: ISeatUpdateEvent): void => {
      // Bảo vệ bỏ qua nếu sự kiện không khớp suất chiếu hiện tại
      if (payload.showtimeId !== showtimeId) {
        return;
      }
      // Chuyển tiếp payload mới nhất vào callback của màn hình chọn ghế
      onSeatUpdateRef.current(payload);
    };

    // Đăng ký đầy đủ các listener trước khi mở kết nối
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('joined', handleJoined);
    socket.on('seat-update', handleSeatUpdate);
    // Mở kết nối tới namespace /seat
    socket.connect();

    // Cleanup bắt buộc khi đổi suất chiếu hoặc rời trang: rời room, gỡ toàn bộ listener và ngắt kết nối
    return () => {
      if (socket.connected) {
        socket.emit('leave-showtime', { showtimeId });
      }
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('joined', handleJoined);
      socket.off('seat-update', handleSeatUpdate);
      socket.disconnect();
      setIsConnected(false);
    };
  }, [showtimeId, isEnabled]);

  // Trả về cờ trạng thái kết nối realtime
  return { isConnected };
}
