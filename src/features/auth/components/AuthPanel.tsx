import { useId, type ReactNode } from 'react';

// Dùng chung bố cục, còn phần nhập liệu do từng màn hình cung cấp.
interface AuthPanelProps {
  // Tên thao tác chính của màn hình.
  title: string;
  // Hướng dẫn ngắn, chỉ dùng khi cần giải thích bước tiếp theo.
  description?: ReactNode;
  // Các trường nhập, trạng thái phản hồi và nút hành động.
  children: ReactNode;
  // Liên kết sang thao tác liên quan, nếu có.
  footer?: ReactNode;
}

/** Hiển thị biểu mẫu tài khoản trong khung sáng thống nhất của CinePulse. */
export function AuthPanel({ title, description, children, footer }: AuthPanelProps) {
  // Nối vùng nội dung với tiêu đề mà không phụ thuộc ID cố định trên từng trang.
  const headingId = useId();

  // Một cột giúp đọc và thao tác theo thứ tự tự nhiên trên cả mobile lẫn desktop.
  return (
    <section aria-labelledby={headingId} className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6 sm:py-14">
      <div className="rounded-xl border border-app-border bg-app-surface px-5 py-6 sm:p-9">
        {/* Tiêu đề và hướng dẫn thuộc cùng một nhóm, tách khỏi các trường nhập. */}
        <header className="mb-6 space-y-2">
          <h1 id={headingId} className="text-2xl font-bold tracking-tight text-app-text sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="break-words text-sm leading-6 text-app-secondary">{description}</p>
          ) : null}
        </header>
        {/* Form hoặc trạng thái của bước hiện tại nằm ở vị trí cố định trong khung. */}
        {children}
        {/* Phân tách hành động phụ để không cạnh tranh với nút gửi biểu mẫu. */}
        {footer ? (
          <div className="mt-6 border-t border-app-border pt-5 text-center text-sm leading-6 text-app-secondary">
            {footer}
          </div>
        ) : null}
      </div>
    </section>
  );
}
