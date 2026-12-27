import { useEffect, useState } from 'react';

/** Chỉ trả giá trị mới khi người dùng đã ngừng thay đổi trong khoảng chờ. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  // Giữ giá trị ổn định gần nhất.
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    // Mỗi lần gõ tiếp thì hẹn giờ cũ bị hủy.
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
