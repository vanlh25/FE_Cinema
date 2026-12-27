import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue';
import { getBookingQuote } from '../services/bookingApi';
import type { BookingQuote, CreateBookingRequest } from '../types/booking.types';

// Chờ khách gõ xong số điểm rồi mới hỏi máy chủ.
const QUOTE_DELAY_MS = 400;

/**
 * Hỏi máy chủ số tiền phải trả của lựa chọn hiện tại, không tự tính ở trình duyệt.
 *
 * @param request Ghế, bắp nước, mã giảm giá và điểm đang chọn
 * @param isEnabled Chỉ hỏi khi ghế còn giữ và chưa gửi tạo đơn
 * @param fetchQuote Nơi tính tiền; quầy vé dùng đường dẫn riêng cho nhân viên
 * @returns Kết quả tính tiền và cờ báo số tiền đã khớp với lựa chọn đang hiện
 */
export function useBookingQuote<T extends CreateBookingRequest>(
  request: T,
  isEnabled: boolean,
  fetchQuote: (request: T, signal: AbortSignal) => Promise<BookingQuote> = getBookingQuote,
) {
  // So sánh theo nội dung vì object được tạo lại ở mỗi lần render.
  const current = JSON.stringify(request);
  const settled = useDebouncedValue(current, QUOTE_DELAY_MS);
  const quote = useQuery({
    queryKey: ['booking-quote', settled],
    queryFn: ({ signal }) => {
      // Dùng đúng lựa chọn đã chờ xong, không dùng giá trị đang gõ dở.
      const body: T = JSON.parse(settled);
      return fetchQuote(body, signal);
    },
    enabled: isEnabled,
    // Giữ số cũ (làm mờ) trong lúc tính lại để khung không nhảy.
    placeholderData: keepPreviousData,
    // Mã sai hoặc thiếu điểm thì thử lại cũng không khác.
    retry: false,
    staleTime: 0,
  });
  // Số tiền chỉ được coi là đúng khi tính cho đúng lựa chọn đang hiện.
  const isCurrent = settled === current && quote.isSuccess && !quote.isPlaceholderData;
  return { quote, isCurrent };
}
