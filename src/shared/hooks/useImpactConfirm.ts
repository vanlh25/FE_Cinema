import { useState } from 'react';
import { AppApiError } from '../../core/types/api.types';

// Câu hỏi đang chờ quản lý trả lời, kèm hàm báo lại kết quả
interface PendingQuestion {
  message: string;
  answer: (isAccepted: boolean) => void;
}

/**
 * Hỏi lại quản lý khi máy chủ báo thao tác ảnh hưởng tới vé đã bán.
 * Máy chủ chưa thay đổi gì cho tới khi yêu cầu được gửi lại kèm xác nhận.
 */
export function useImpactConfirm() {
  // Không có câu hỏi nào thì hộp thoại đóng
  const [question, setQuestion] = useState<PendingQuestion | null>(null);

  /** Gửi yêu cầu; nếu cần xác nhận thì đợi quản lý trả lời rồi mới gửi lại. */
  async function withConfirm<T>(send: (isConfirmed: boolean) => Promise<T>): Promise<T> {
    try {
      // Lần đầu luôn gửi chưa xác nhận để máy chủ tính số vé bị ảnh hưởng
      return await send(false);
    } catch (error) {
      // Lỗi khác vẫn hiển thị như bình thường
      if (!(error instanceof AppApiError) || error.code !== 'CONFIRMATION_REQUIRED') throw error;
      // Tạm dừng tại đây tới khi quản lý bấm một trong hai nút
      const isAccepted = await new Promise<boolean>((answer) => setQuestion({ message: error.message, answer }));
      // Đóng hộp thoại sau khi có câu trả lời
      setQuestion(null);
      // Dừng lại thì báo rõ là chưa có gì thay đổi
      if (!isAccepted) throw new AppApiError('Bạn đã dừng thao tác, chưa có gì thay đổi.', 409, 'CONFIRMATION_DECLINED');
      return send(true);
    }
  }

  return { question, withConfirm };
}

// Kiểu dữ liệu truyền cho hộp thoại xác nhận
export type ImpactQuestion = ReturnType<typeof useImpactConfirm>['question'];
