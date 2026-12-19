import { useQuery } from '@tanstack/react-query';
import { fetchHomePageData } from '../services/homeService';

// Khóa query ổn định giúp các lần quay lại Trang chủ dùng lại cache TanStack Query.
const HOME_QUERY_KEY = ['home-page'] as const;

/**
 * Quản lý server state của Trang chủ và cung cấp thao tác tải lại cho ErrorState.
 *
 * @returns Dữ liệu HomeService cùng các trạng thái loading/error/success.
 */
export function useHomeData() {
  // Query tự retry theo cấu hình chung nhưng không gọi lại khi đổi tab trình duyệt.
  return useQuery({
    queryKey: HOME_QUERY_KEY,
    queryFn: fetchHomePageData,
  });
}
