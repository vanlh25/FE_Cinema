import { useEffect, useRef, useState } from 'react';
import { normalizeApiError } from '../../../core/api/httpClient';
import { authService } from '../services/authService';
import type { EOtpPurpose } from '../types/auth.types';

// Đồng bộ với khoảng cách tối thiểu giữa hai lần gửi mã trên Backend.
const RESEND_SECONDS = 60;
// Dùng mốc thời gian thực để bộ đếm đúng khi tab chạy nền.
const MILLISECONDS_PER_SECOND = 1_000;
// Mã lỗi dành riêng cho thời gian chờ gửi lại; khác giới hạn IP toàn cục.
const OTP_COOLDOWN_CODE = 'OTP_COOLDOWN';

// Lưu thông tin đã gửi mã, không bao giờ lưu mã OTP trong hook này.
interface OtpChallenge {
  // Địa chỉ email mà mã gần nhất được gửi tới.
  email: string;
  // Mốc cho phép người dùng thử gửi lại.
  resendAt: number;
}

/**
 * Điều phối gửi mã và thời gian chờ theo email hiện tại.
 *
 * @param purpose Mục đích OTP tương ứng với màn hình đang dùng.
 * @returns Email nhận mã, nút gửi lại và thông tin phản hồi cho giao diện.
 */
export function useOtpChallenge(purpose: EOtpPurpose) {
  // Email hiện diện khi người dùng đã vào bước xác minh.
  const [email, setEmail] = useState<string | null>(null);
  // Giữ lần gửi gần nhất khi người dùng quay lại sửa email.
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  // Chỉ cập nhật thời gian khi còn thời hạn gửi lại.
  const [now, setNow] = useState(Date.now);
  // Phản hồi riêng cho việc gửi mã, không đụng đến lỗi xác minh.
  const [sendError, setSendError] = useState('');
  // Trạng thái hiển thị của bước gửi mã và nút gửi lại.
  const [isSending, setIsSending] = useState(false);
  // Khóa đồng bộ để hai lần bấm liền nhau không tạo hai yêu cầu.
  const isSendingRef = useRef(false);

  // Mốc thời gian này chỉ dùng cho đúng email mà mã đang được xác minh.
  const resendAt = challenge?.email === email ? challenge?.resendAt ?? 0 : 0;
  // Tính số giây còn lại từ mốc tuyệt đối thay vì luôn trừ một sau mỗi tick.
  const remainingSeconds = Math.max(0, Math.ceil((resendAt - now) / MILLISECONDS_PER_SECOND));

  useEffect(() => {
    // Dừng bộ đếm khi đã có thể gửi lại hoặc đã rời bước xác minh.
    if (!remainingSeconds) {
      return;
    }

    // Đọc lại đồng hồ sau mỗi giây, kể cả khi trình duyệt tạm dừng timer.
    const timeout = window.setTimeout(() => setNow(Date.now()), MILLISECONDS_PER_SECOND);
    // Dọn timer khi mở lại form email hoặc khi rời trang.
    return () => window.clearTimeout(timeout);
  }, [now, remainingSeconds]);

  /** Gửi mã mới hoặc trở lại bước xác minh nếu mã vừa yêu cầu vẫn đang dùng được. */
  async function sendCode(requestedEmail: string): Promise<boolean> {
    // Không xếp hàng một yêu cầu trùng khi lần gửi trước đang xử lý.
    if (isSendingRef.current) {
      return false;
    }

    // Xóa thông báo cũ trước lần thử tiếp theo.
    setSendError('');
    // Đồng bộ thời gian ngay khi thao tác, không chờ tick gần nhất.
    const requestedAt = Date.now();
    setNow(requestedAt);

    // Quay lại đúng email vừa gửi thì cho nhập mã cũ thay vì gọi gửi lại sớm.
    if (challenge?.email === requestedEmail && challenge.resendAt > requestedAt) {
      setEmail(requestedEmail);
      return false;
    }

    // Khóa nút ngay trước khi bắt đầu gọi API.
    isSendingRef.current = true;
    setIsSending(true);

    try {
      // Backend tạo và gửi mã theo mục đích của màn hình.
      await authService.sendOtp({ email: requestedEmail, purpose });
      // Dùng thời điểm nhận thành công để tính đủ thời gian chờ.
      const sentAt = Date.now();
      setNow(sentAt);
      setChallenge({ email: requestedEmail, resendAt: sentAt + RESEND_SECONDS * MILLISECONDS_PER_SECOND });
      setEmail(requestedEmail);
      // Báo cho form biết mã cũ đã được thay thế và cần xóa khỏi ô nhập.
      return true;
    } catch (error) {
      // Hiện nguyên nhân có thể xử lý thay vì để người dùng chờ vô hạn.
      const apiError = normalizeApiError(error);
      setSendError(apiError.message);

      // Nếu hết thời gian chờ ở FE nhưng Backend vẫn chưa cho gửi, áp dụng lại khoảng chờ.
      if (apiError.code === OTP_COOLDOWN_CODE) {
        const rejectedAt = Date.now();
        setNow(rejectedAt);
        setChallenge({ email: requestedEmail, resendAt: rejectedAt + RESEND_SECONDS * MILLISECONDS_PER_SECOND });
        // Mã đã gửi ở phiên trước vẫn có thể nhập ngay, không cần gửi lại.
        setEmail(requestedEmail);
      }

      return false;
    } finally {
      // Cả lỗi lẫn thành công đều phải giải phóng nút gửi.
      isSendingRef.current = false;
      setIsSending(false);
    }
  }

  /** Quay lại chọn email, vẫn giữ thời điểm của lần gửi gần nhất. */
  function editEmail(): void {
    // Rời bước xác minh để form mã và mật khẩu được hủy theo cây giao diện.
    setEmail(null);
    // Không mang lỗi gửi mã sang email khác.
    setSendError('');
  }

  // Chỉ trả những gì hai bước biểu mẫu cần sử dụng.
  return { email, remainingSeconds, sendError, isSending, sendCode, editEmail };
}
