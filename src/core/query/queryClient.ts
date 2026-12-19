import { QueryClient } from '@tanstack/react-query';
import { AppApiError } from '../types/api.types';

// Thời gian dữ liệu được coi là còn mới (30 giây) trước khi TanStack Query cần tải lại ngầm
const DEFAULT_STALE_TIME_MS = 30_000;
// Thời gian giữ bộ nhớ đệm không hoạt động (5 phút) trước khi dọn rác
const DEFAULT_GC_TIME_MS = 5 * 60_000;
// Danh sách mã lỗi HTTP phía client không nên retry vô ích
const NON_RETRYABLE_STATUS_CODES = new Set([400, 401, 403, 404, 409, 422]);

/**
 * Quyết định có nên thử gọi lại API khi query thất bại hay không.
 *
 * @param failureCount Số lần đã thất bại trước đó
 * @param error Ngoại lệ ném ra từ service API
 * @returns true nếu chỉ mới lỗi lần đầu và là lỗi mạng/server tạm thời
 */
function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  // Không thử lại đối với lỗi phân quyền, sai dữ liệu hoặc không tìm thấy tài nguyên
  if (
    error instanceof AppApiError &&
    NON_RETRYABLE_STATUS_CODES.has(error.status)
  ) {
    return false;
  }
  // Chỉ thử lại tối đa 1 lần cho lỗi mạng tạm thời hoặc lỗi máy chủ 5xx
  return failureCount < 1;
}

/**
 * Tạo mới một đối tượng QueryClient chuẩn cấu hình cho ứng dụng hoặc cho từng ca Unit Test.
 *
 * @returns Instance QueryClient dùng cho QueryClientProvider
 */
export function createAppQueryClient(): QueryClient {
  // Trả về QueryClient với cấu hình caching và retry tối ưu cho Web rạp chiếu phim
  return new QueryClient({
    // Thiết lập hành vi mặc định cho tất cả hook useQuery và useMutation
    defaultOptions: {
      // Cấu hình mặc định cho các lệnh đọc dữ liệu (GET)
      queries: {
        // Giữ dữ liệu tươi trong 30 giây giảm gọi API trùng lặp khi chuyển qua lại giữa các màn hình
        staleTime: DEFAULT_STALE_TIME_MS,
        // Lưu cache 5 phút trong bộ nhớ để thao tác quay lại trang tức thì
        gcTime: DEFAULT_GC_TIME_MS,
        // Áp dụng quy tắc retry thông minh tránh spam lỗi 401/403/404
        retry: shouldRetryQuery,
        // Tắt tự động gọi lại mỗi khi người dùng đổi tab trình duyệt
        refetchOnWindowFocus: false,
      },
      // Cấu hình mặc định cho các thao tác ghi dữ liệu (POST/PUT/DELETE)
      mutations: {
        // Không tự retry thao tác ghi để tránh tạo trùng booking hoặc thanh toán kép
        retry: false,
      },
    },
  });
}

// Instance QueryClient dùng chung toàn cục cho ứng dụng chạy thật
export const appQueryClient = createAppQueryClient();
