import { Link, type LinkProps } from 'react-router-dom';

/** Liên kết tài khoản có vùng bấm và viền focus đồng nhất giữa các biểu mẫu. */
export function AuthLink(props: LinkProps) {
  // Dùng thẻ liên kết thực để hỗ trợ bàn phím, mở tab mới và điều hướng trình duyệt.
  return (
    <Link
      className="inline-flex min-h-9 items-center rounded text-sm font-semibold text-brand-text-light underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      {...props}
    />
  );
}
