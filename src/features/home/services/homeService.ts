import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { HomeApiResponse, IHomePageData } from '../types/home.types';

/**
 * Tải dữ liệu tổng hợp cho Trang chủ từ Backend.
 *
 * @returns Payload phim, rạp, suất chiếu và ưu đãi đã được chuẩn hóa.
 */
export async function fetchHomePageData(): Promise<IHomePageData> {
  // Gọi endpoint duy nhất để Backend giữ trách nhiệm tổng hợp và cache dữ liệu.
  const response = await httpClient.get<HomeApiResponse>('/home');
  // Bóc lớp ApiResponse để hook chỉ nhận dữ liệu nghiệp vụ.
  return unwrapApiData(response.data);
}
