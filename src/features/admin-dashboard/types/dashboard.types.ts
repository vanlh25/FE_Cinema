import type { IPaginationMeta } from '../../../core/types/api.types';

// Nhãn tiếng Việt cho 4 khung thời gian mà endpoint GET /statistics/revenue hỗ trợ.
export const REVENUE_TIME_FRAME_LABELS = {
  day: 'Theo ngày',
  week: 'Theo tuần',
  month: 'Theo tháng',
  year: 'Theo năm',
} as const;

// Kiểu khung thời gian thống kê khớp với ERevenueTimeFrame ở Backend.
export type RevenueTimeFrame = keyof typeof REVENUE_TIME_FRAME_LABELS;

// Một điểm dữ liệu doanh thu theo kỳ trả về từ GET /statistics/revenue.
export interface RevenueStatisticItem {
  // Chuỗi kỳ thống kê theo múi giờ Việt Nam (YYYY-MM-DD, IYYY-IW, YYYY-MM hoặc YYYY).
  period: string;
  // Tổng doanh thu đơn đã thanh toán tính bằng VND.
  revenue: number;
}

// Một dòng hiệu suất phim trả về từ GET /statistics/movies.
export interface MoviePerformanceItem {
  // ID phim trong PostgreSQL.
  id: number;
  // Tên phim chính thức.
  title: string;
  // Đường dẫn ảnh poster có thể rỗng nếu chưa tải lên.
  poster: string | null;
  // Tổng số vé hợp lệ thuộc đơn PAID đã bán.
  ticketsSold: number;
  // Tổng doanh thu vé thuộc đơn PAID (VND).
  revenue: number;
  // Tỷ lệ lấp đầy (%) tính trên tổng sức chứa các suất không bị hủy.
  occupancyRate: number;
}

// Kết quả hiệu suất phim kèm metadata phân trang do server trả về.
export interface MoviePerformanceResult {
  // Danh sách hiệu suất phim của trang hiện tại.
  items: MoviePerformanceItem[];
  // Thông tin phân trang chuẩn của API.
  pagination: IPaginationMeta;
}

// Chỉ số tổng quan toàn hệ thống trả về từ GET /statistics/summary.
export interface DashboardSummaryData {
  // Tổng doanh thu toàn hệ thống từ đơn PAID (VND).
  revenue: number;
  // Tổng số vé hợp lệ đã thanh toán.
  tickets: number;
  // Tổng số rạp chiếu hiện có.
  cinemas: number;
  // Số lượng phim đang ở trạng thái NOW_SHOWING.
  activeMovies: number;
}

// Trạng thái bộ lọc Dashboard được đồng bộ hai chiều với URLSearchParams.
export interface DashboardFilterQuery {
  // Khung gom nhóm doanh thu theo kỳ.
  timeFrame: RevenueTimeFrame;
  // Ngày bắt đầu dạng YYYY-MM-DD hoặc chuỗi rỗng khi không lọc.
  startDate: string;
  // Ngày kết thúc dạng YYYY-MM-DD hoặc chuỗi rỗng khi không lọc.
  endDate: string;
  // Trang hiện tại của bảng hiệu suất phim (bắt đầu từ 1).
  moviePage: number;
  // Số lượng phim mỗi trang của bảng hiệu suất.
  moviePageSize: number;
}
