// Nội dung phản hồi luôn có thông điệp; trạng thái thành công được dùng khi quay về đăng nhập.
interface AuthFeedbackProps {
  // Mô tả kết quả hoặc cách người dùng có thể xử lý lỗi.
  message: string;
  // Dùng hai biến thể ngữ nghĩa thay vì suy ra màu từ nội dung thông báo.
  tone?: 'error' | 'success';
}

/** Hiển thị phản hồi không gắn với một trường nhập cụ thể. */
export function AuthFeedback({ message, tone = 'error' }: AuthFeedbackProps) {
  // Lỗi cần được đọc ngay; thông báo thành công dùng mức ưu tiên thông thường.
  const isError = tone === 'error';
  // Áp dụng các token có tương phản phù hợp ở bề mặt sáng.
  const colors = isError
    ? 'bg-surface-danger-bg text-surface-danger-text'
    : 'bg-surface-success-bg text-surface-success-text';

  // Không để thông điệp dài làm rộng form trên màn hình nhỏ.
  return (
    <p role={isError ? 'alert' : 'status'} className={`break-words rounded-lg px-3.5 py-3 text-sm leading-6 ${colors}`}>
      {message}
    </p>
  );
}
