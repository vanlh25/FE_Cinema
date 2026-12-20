import { MoviePerformanceSection } from '../components/MoviePerformanceSection';
import { RevenueChartSection } from '../components/RevenueChartSection';
import { SummaryKpiGrid } from '../components/SummaryKpiGrid';
import { useAdminDashboard } from '../hooks/useAdminDashboard';

/**
 * Trang Dashboard thống kê doanh thu, hiệu suất phim và tỷ lệ lấp đầy cho Admin (/admin).
 * Mỗi khối dữ liệu tự xử lý Loading, Error, Retry và Empty độc lập.
 *
 * @returns Màn hình tổng quan thống kê bên trong AdminLayout
 */
export default function AdminDashboardPage() {
  // Đọc trạng thái bộ lọc URL và 3 truy vấn thống kê từ hook chuyên trách.
  const {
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
  } = useAdminDashboard();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Tiêu đề chính ngắn gọn định hướng khu vực thống kê */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-app-text">
          Thống kê doanh thu &amp; hiệu suất
        </h1>
        <p className="mt-1 text-sm text-app-secondary">
          Theo dõi doanh thu bán vé, lượng vé phát hành và tỷ lệ lấp đầy ghế theo thời gian thực.
        </p>
      </div>

      {/* Khối 1: 4 thẻ KPI tổng quan toàn hệ thống */}
      <SummaryKpiGrid
        data={summaryQuery.data}
        isPending={summaryQuery.isPending}
        isError={summaryQuery.isError}
        error={summaryQuery.error}
        onRetry={() => void summaryQuery.refetch()}
      />

      {/* Khối 2: Biểu đồ doanh thu lọc theo kỳ và khoảng ngày (đồng bộ URL) */}
      <RevenueChartSection
        query={{
          timeFrame: query.timeFrame,
          startDate: query.startDate,
          endDate: query.endDate,
        }}
        dateRangeError={dateRangeError}
        items={revenueQuery.data}
        isPending={revenueQuery.isPending}
        isError={revenueQuery.isError}
        error={revenueQuery.error}
        onTimeFrameChange={setTimeFrame}
        onDateChange={setRevenueFilter}
        onReset={resetRevenueFilter}
        onRetry={() => void revenueQuery.refetch()}
      />

      {/* Khối 3: Bảng hiệu suất từng phim & tỷ lệ lấp đầy có phân trang */}
      <MoviePerformanceSection
        items={moviePerformanceQuery.data?.items}
        pagination={moviePerformanceQuery.data?.pagination}
        isPending={moviePerformanceQuery.isPending || isCorrectingMoviePage}
        isError={moviePerformanceQuery.isError}
        error={moviePerformanceQuery.error}
        onPageChange={setMoviePage}
        onRetry={() => void moviePerformanceQuery.refetch()}
      />
    </div>
  );
}
