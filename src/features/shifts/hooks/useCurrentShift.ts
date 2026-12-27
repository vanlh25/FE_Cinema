import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../core/auth/useAuth';
import { fetchCurrentShift } from '../services/shiftsApi';

// Tiền tố chung để làm mới mọi dữ liệu ca sau khi mở, chốt ca hoặc thu tiền.
export const SHIFTS_QUERY_KEY = ['shifts'] as const;

/** Ca đang mở của người đăng nhập, dùng ở trang ca và quầy vé. */
export function useCurrentShift() {
  // Đổi tài khoản trên cùng máy thì không dùng lại ca của người trước.
  const { user } = useAuth();
  return useQuery({
    queryKey: [...SHIFTS_QUERY_KEY, 'current', user?.id],
    queryFn: ({ signal }) => fetchCurrentShift(signal),
    // Số tiền trong ca đổi sau mỗi đơn nên luôn đọc lại.
    staleTime: 0,
  });
}
