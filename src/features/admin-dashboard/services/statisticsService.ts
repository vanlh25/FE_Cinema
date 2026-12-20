import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import {
  REVENUE_TIME_FRAME_LABELS,
  type DashboardFilterQuery,
  type DashboardSummaryData,
  type MoviePerformanceItem,
  type MoviePerformanceResult,
  type RevenueStatisticItem,
  type RevenueTimeFrame,
} from '../types/dashboard.types';

// Giá trị mặc định khớp với GetRevenueQueryDto và PaginationQueryDto của Backend.
export const DEFAULT_TIME_FRAME: RevenueTimeFrame = 'month';
export const DEFAULT_MOVIE_PAGE = 1;
export const DEFAULT_MOVIE_PAGE_SIZE = 10;
const MAX_MOVIE_PAGE_SIZE = 100;
// Định dạng ngày chuẩn YYYY-MM-DD dùng cho input date và query BE.
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Bộ định dạng số nguyên tiếng Việt dùng chung cho số lượng vé, rạp và phim.
const integerFormatter = new Intl.NumberFormat('vi-VN');

/** Kiểm tra chuỗi khung thời gian có nằm trong 4 giá trị BE hỗ trợ hay không. */
export function isRevenueTimeFrame(value: string): value is RevenueTimeFrame {
  // Chỉ chấp nhận khóa thực tế thuộc bảng nhãn timeFrame.
  return Object.hasOwn(REVENUE_TIME_FRAME_LABELS, value);
}

/** Kiểm tra chuỗi ngày có đúng dạng YYYY-MM-DD và là ngày lịch hợp lệ hay không. */
export function isValidIsoDate(value: string): boolean {
  // Loại bỏ ngay chuỗi không khớp mẫu YYYY-MM-DD.
  if (!ISO_DATE_PATTERN.test(value)) return false;
  // Kiểm tra ngày thực tế trong lịch để chặn ngày giả như 2026-02-31.
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Đọc số nguyên dương an toàn từ URLSearchParams. */
function parsePositiveInt(value: string | null, fallback: number): number {
  // Từ chối số âm, số thập phân hoặc chuỗi chứa chữ.
  if (!value || !/^\d+$/.test(value)) return fallback;
  // Ép sang số và kiểm tra giới hạn số nguyên an toàn.
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

/** Chuẩn hóa tham số URL thành bộ lọc hợp lệ cho Dashboard Admin. */
export function parseDashboardQuery(params: URLSearchParams): DashboardFilterQuery {
  // Đọc khung thời gian từ URL, rơi về 'month' nếu sai giá trị.
  const rawTimeFrame = params.get('timeFrame') ?? '';
  const timeFrame = isRevenueTimeFrame(rawTimeFrame) ? rawTimeFrame : DEFAULT_TIME_FRAME;
  // Đọc hai mốc ngày lọc và bỏ qua nếu không đúng định dạng YYYY-MM-DD.
  const rawStartDate = params.get('startDate')?.trim() ?? '';
  const rawEndDate = params.get('endDate')?.trim() ?? '';
  const startDate = isValidIsoDate(rawStartDate) ? rawStartDate : '';
  const endDate = isValidIsoDate(rawEndDate) ? rawEndDate : '';
  // Đọc thông số phân trang bảng hiệu suất phim theo trần của BE.
  const moviePageSize = Math.min(
    parsePositiveInt(params.get('moviePageSize'), DEFAULT_MOVIE_PAGE_SIZE),
    MAX_MOVIE_PAGE_SIZE,
  );
  const moviePage = parsePositiveInt(params.get('moviePage'), DEFAULT_MOVIE_PAGE);
  // Trả về đối tượng lọc thống nhất giữa URL, biểu mẫu và cache TanStack Query.
  return { timeFrame, startDate, endDate, moviePage, moviePageSize };
}

/** Ghi bộ lọc Dashboard lên URLSearchParams mà vẫn giữ các query không liên quan. */
export function serializeDashboardQuery(
  query: DashboardFilterQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  // Tạo bản sao để không sửa trực tiếp URLSearchParams hiện hành.
  const next = new URLSearchParams(params);
  // Xóa các khóa cũ của Dashboard trước khi ghi giá trị mới.
  for (const key of ['timeFrame', 'startDate', 'endDate', 'moviePage', 'moviePageSize']) {
    next.delete(key);
  }
  // Chỉ ghi timeFrame khi khác mặc định 'month' để URL gọn gàng.
  if (query.timeFrame !== DEFAULT_TIME_FRAME) next.set('timeFrame', query.timeFrame);
  // Chỉ ghi mốc ngày khi người dùng có chọn ngày hợp lệ.
  if (query.startDate) next.set('startDate', query.startDate);
  if (query.endDate) next.set('endDate', query.endDate);
  // Chỉ ghi số trang khi khác trang 1.
  if (query.moviePage !== DEFAULT_MOVIE_PAGE) next.set('moviePage', String(query.moviePage));
  if (query.moviePageSize !== DEFAULT_MOVIE_PAGE_SIZE) {
    next.set('moviePageSize', String(query.moviePageSize));
  }
  return next;
}

/** Định dạng số nguyên theo chuẩn dấu chấm phân tách nghìn của tiếng Việt. */
export function formatIntegerVi(value: number): string {
  // Bảo vệ trước giá trị NaN hoặc Infinity nếu dữ liệu bất thường.
  return integerFormatter.format(Number.isFinite(value) ? value : 0);
}

/** Định dạng nhãn trục Y biểu đồ doanh thu gọn gàng theo đơn vị tỷ / triệu / nghìn VND. */
export function formatCompactVnd(amount: number): string {
  // Đảm bảo số hợp lệ trước khi chia bậc đơn vị.
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe >= 1_000_000_000) {
    return `${(safe / 1_000_000_000).toFixed(1).replace('.', ',')} tỷ`;
  }
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(1).replace('.', ',')} tr`;
  }
  if (safe >= 1_000) {
    return `${Math.round(safe / 1_000)} nghìn`;
  }
  return `${Math.round(safe)} ₫`;
}

/** Chuyển chuỗi kỳ thống kê từ PostgreSQL TO_CHAR sang nhãn tiếng Việt dễ đọc. */
export function formatRevenuePeriodLabel(period: string, timeFrame: RevenueTimeFrame): string {
  // Theo ngày: YYYY-MM-DD -> dd/MM/yyyy.
  if (timeFrame === 'day' && /^\d{4}-\d{2}-\d{2}$/.test(period)) {
    const [year, month, day] = period.split('-');
    return `${day}/${month}/${year}`;
  }
  // Theo tuần ISO: IYYY-IW -> Tuần IW / IYYY.
  if (timeFrame === 'week' && /^\d{4}-\d{2}$/.test(period)) {
    const [year, week] = period.split('-');
    return `Tuần ${week}/${year}`;
  }
  // Theo tháng: YYYY-MM -> Tháng MM/YYYY.
  if (timeFrame === 'month' && /^\d{4}-\d{2}$/.test(period)) {
    const [year, month] = period.split('-');
    return `${month}/${year}`;
  }
  // Theo năm: giữ nguyên YYYY hoặc chuỗi gốc.
  return period;
}

/** Gọi API lấy 4 chỉ số tổng quan toàn hệ thống cho Admin. */
export async function fetchDashboardSummary(signal: AbortSignal): Promise<DashboardSummaryData> {
  // Gửi request tới endpoint được bảo vệ bởi JwtAuthGuard + RolesGuard(ADMIN).
  const response = await httpClient.get<IApiResponse<DashboardSummaryData>>('/statistics/summary', {
    signal,
  });
  return unwrapApiData(response.data);
}

/** Gọi API lấy chuỗi doanh thu theo khung thời gian và khoảng ngày tùy chọn. */
export async function fetchRevenueStatistics(
  params: Pick<DashboardFilterQuery, 'timeFrame' | 'startDate' | 'endDate'>,
  signal: AbortSignal,
): Promise<RevenueStatisticItem[]> {
  // Không gửi startDate/endDate rỗng để tránh lỗi @IsDateString() ở Backend.
  const queryParams: Record<string, string> = { timeFrame: params.timeFrame };
  if (params.startDate) queryParams.startDate = params.startDate;
  if (params.endDate) queryParams.endDate = params.endDate;
  // Gọi API thống kê doanh thu và bóc tách dữ liệu từ ApiResponse.
  const response = await httpClient.get<IApiResponse<RevenueStatisticItem[]>>(
    '/statistics/revenue',
    { params: queryParams, signal },
  );
  return unwrapApiData(response.data);
}

/** Gọi API lấy bảng hiệu suất từng phim có phân trang từ PostgreSQL. */
export async function fetchMoviePerformance(
  page: number,
  pageSize: number,
  signal: AbortSignal,
): Promise<MoviePerformanceResult> {
  // Truyền đúng tham số phân trang chuẩn của PaginationQueryDto.
  const response = await httpClient.get<IApiResponse<MoviePerformanceItem[]>>(
    '/statistics/movies',
    { params: { page, pageSize }, signal },
  );
  const items = unwrapApiData(response.data);
  // Đảm bảo metadata phân trang luôn tồn tại để render điều hướng chính xác.
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang hiệu suất phim.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { items, pagination: response.data.pagination };
}
