import { skipToken, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isScheduleDate, parsePublicId, todayInVietnam } from '../../../shared/utils/publicSchedule';
import { fetchCinemaShowtimes, fetchScheduleCinemas } from '../services/showtimesService';

/**
 * Đọc rạp và ngày từ URL, đồng bộ khi chọn hoặc dùng Back/Forward.
 *
 * @param onlyCinemaId Giới hạn ở một rạp, dùng cho nhân viên bán vé tại quầy
 */
export function useCinemaSchedule(onlyCinemaId?: number) {
  // URL là trạng thái đã áp dụng, không sao chép thành useState.
  const [params, setParams] = useSearchParams();
  // Danh mục dùng chung giữa các lần tra, độc lập với bộ lọc ngày.
  const cinemas = useQuery({ queryKey: ['schedule-cinemas'], queryFn: ({ signal }) => fetchScheduleCinemas(signal) });
  // URL ngày sai quay về ngày hiện tại theo giờ Việt Nam.
  const requestedDate = params.get('date');
  const date = isScheduleDate(requestedDate) ? requestedDate : todayInVietnam();
  // Không tra lịch cho ID không có mặt trong danh sách rạp hoạt động.
  const requestedCinemaId = parsePublicId(params.get('cinemaId'));
  // Nhân viên chỉ thấy rạp của mình dù địa chỉ trang ghi rạp khác.
  const options = onlyCinemaId === undefined ? cinemas.data : cinemas.data?.filter((item) => item.id === onlyCinemaId);
  const cinema = options?.find((item) => item.id === requestedCinemaId) ?? options?.[0];
  const cinemaId = cinema?.id;
  // Query bị hủy khi đổi rạp/ngày để dữ liệu cũ không nhảy vào màn hình.
  const schedule = useQuery({
    queryKey: ['cinema-showtimes', cinemaId, date],
    queryFn: cinemaId === undefined ? skipToken : ({ signal }) => fetchCinemaShowtimes(cinemaId, date, signal),
  });

  // Chuẩn hóa URL hiện tại nhưng không tạo thêm một mục lịch sử.
  useEffect(() => {
    // Chỉ sửa URL sau khi đã biết rạp hợp lệ và giá trị chuẩn.
    if (cinemaId !== undefined && (params.get('cinemaId') !== String(cinemaId) || requestedDate !== date)) {
      // Giữ lại tham số khác và cập nhật rạp/ngày cùng lúc.
      const next = new URLSearchParams(params);
      next.set('cinemaId', String(cinemaId));
      next.set('date', date);
      setParams(next, { replace: true });
    }
  }, [cinemaId, date, params, requestedDate, setParams]);

  /** Mỗi thao tác có một mục lịch sử, giữ điều kiện còn lại. */
  function selectSchedule(nextCinemaId: number, nextDate: string) {
    // Ghi cả hai điều kiện trong một lần để không gửi truy vấn trung gian.
    const next = new URLSearchParams(params);
    next.set('cinemaId', String(nextCinemaId));
    next.set('date', nextDate);
    // Không tạo history trùng khi chọn lại cùng ngày/rạp.
    if (params.toString() !== next.toString()) setParams(next);
  }

  // Trả dữ liệu theo query, bộ lọc chuẩn hóa và hành động điều hướng.
  return { cinema, cinemas, options, date, schedule, selectSchedule };
}
