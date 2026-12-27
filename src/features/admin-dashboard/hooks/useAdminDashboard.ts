import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_MOVIE_PAGE,
  DEFAULT_TIME_FRAME,
  fetchDashboardSummary,
  fetchMoviePerformance,
  fetchRevenueStatistics,
  parseDashboardQuery,
  serializeDashboardQuery,
} from '../services/statisticsService';
import type { DashboardFilterQuery, RevenueTimeFrame } from '../types/dashboard.types';

// Tiền tố query key dùng chung để các màn quản trị khác có thể invalidate khi cần.
export const ADMIN_STATISTICS_QUERY_KEY = ['admin-statistics'] as const;

/**
 * Hook điều phối 3 truy vấn thống kê Admin độc lập và đồng bộ kỳ lọc lên URL.
 *
 * @returns Bộ lọc hiện tại, lỗi khoảng ngày, hàm cập nhật lọc/trang và 3 kết quả Query
 */
export function useAdminDashboard() {
  // Dùng URLSearchParams làm nguồn chân lý cho kỳ lọc và phân trang hiệu suất phim.
  const [searchParams, setSearchParams] = useSearchParams();
  // Chuẩn hóa tham số từ URL mỗi lần đường dẫn thay đổi.
  const query = useMemo(() => parseDashboardQuery(searchParams), [searchParams]);

  // Kiểm tra hợp lệ khoảng ngày trước khi gửi request thống kê doanh thu.
  const dateRangeError = useMemo(() => {
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      return 'Ngày bắt đầu không được lớn hơn ngày kết thúc.';
    }
    return null;
  }, [query.startDate, query.endDate]);

  // Khối 1: Chỉ số tổng quan toàn hệ thống (không phụ thuộc kỳ lọc ngày).
  const summaryQuery = useQuery({
    queryKey: [...ADMIN_STATISTICS_QUERY_KEY, 'summary'],
    queryFn: ({ signal }) => fetchDashboardSummary(signal),
  });

  // Khối 2: Doanh thu theo kỳ và khoảng ngày; tạm dừng gọi API nếu khoảng ngày đang sai.
  const revenueQuery = useQuery({
    queryKey: [
      ...ADMIN_STATISTICS_QUERY_KEY,
      'revenue',
      query.timeFrame,
      query.startDate,
      query.endDate,
    ],
    queryFn: ({ signal }) =>
      fetchRevenueStatistics(
        {
          timeFrame: query.timeFrame,
          startDate: query.startDate,
          endDate: query.endDate,
        },
        signal,
      ),
    enabled: dateRangeError === null,
  });

  // Khối 3: Bảng hiệu suất từng phim kèm tỷ lệ lấp đầy có phân trang.
  const moviePerformanceQuery = useQuery({
    queryKey: [
      ...ADMIN_STATISTICS_QUERY_KEY,
      'movies',
      query.moviePage,
      query.moviePageSize,
    ],
    queryFn: ({ signal }) =>
      fetchMoviePerformance(query.moviePage, query.moviePageSize, signal),
  });

  // Đọc metadata phân trang để tự điều chỉnh nếu deep link moviePage vượt tổng trang thực tế.
  const pagination = moviePerformanceQuery.data?.pagination;
  const isCorrectingMoviePage = Boolean(
    pagination &&
      pagination.totalPages > 0 &&
      query.moviePage > pagination.totalPages,
  );

  // Tự chuyển URL về trang cuối hợp lệ khi deep link vượt phạm vi trang của server.
  useEffect(() => {
    if (!pagination || pagination.totalPages <= 0) return;
    if (query.moviePage <= pagination.totalPages) return;
    const corrected: DashboardFilterQuery = {
      ...query,
      moviePage: pagination.totalPages,
    };
    setSearchParams(serializeDashboardQuery(corrected, searchParams), { replace: true });
  }, [pagination, query, searchParams, setSearchParams]);

  // Cập nhật khung thời gian hoặc mốc ngày lọc lên URL mà vẫn giữ trang hiện tại của bảng phim.
  const setRevenueFilter = (
    patch: Partial<Pick<DashboardFilterQuery, 'timeFrame' | 'startDate' | 'endDate'>>,
  ) => {
    const next: DashboardFilterQuery = { ...query, ...patch };
    setSearchParams(serializeDashboardQuery(next, searchParams));
  };

  // Đưa bộ lọc doanh thu về mặc định (theo tháng, không giới hạn ngày).
  const resetRevenueFilter = () => {
    const next: DashboardFilterQuery = {
      ...query,
      timeFrame: DEFAULT_TIME_FRAME,
      startDate: '',
      endDate: '',
    };
    setSearchParams(serializeDashboardQuery(next, searchParams));
  };

  // Đổi trang cho bảng hiệu suất phim và lưu vào lịch sử duyệt web.
  const setMoviePage = (moviePage: number) => {
    const next: DashboardFilterQuery = {
      ...query,
      moviePage: Math.max(DEFAULT_MOVIE_PAGE, moviePage),
    };
    setSearchParams(serializeDashboardQuery(next, searchParams));
  };

  // Hàm tiện ích đổi nhanh khung thời gian trên thanh tab.
  const setTimeFrame = (timeFrame: RevenueTimeFrame) => {
    setRevenueFilter({ timeFrame });
  };

  return {
    query,
    dateRangeError,
    isCorrectingMoviePage,
    summaryQuery,
    revenueQuery,
    moviePerformanceQuery,
    setTimeFrame,
    setRevenueFilter,
    resetRevenueFilter,
    setMoviePage,
  };
}
