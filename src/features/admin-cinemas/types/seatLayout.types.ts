import type { SeatType } from '../../../core/types/seat.types';
import type { RoomType } from './adminCinemas.types';

// Một ghế trên màn vẽ; ghế mới thêm chưa có id.
export interface LayoutSeat {
  id?: number;
  row: string;
  number: number;
  seatType: SeatType;
  gridRow: number;
  gridColumn: number;
  // Đã từng bán vé nên không đổi tên được.
  isUsed: boolean;
  // Đang có khách ở suất sắp chiếu nên không gỡ, không đổi loại được.
  isLocked: boolean;
}

// Dữ liệu từ GET /cinemas/rooms/:roomId/layout.
export interface RoomLayout {
  roomId: number;
  roomType: RoomType;
  // Phòng VIP không có ghế thường, phòng đôi chỉ có ghế đôi.
  allowedSeatTypes: SeatType[];
  seats: LayoutSeat[];
}
