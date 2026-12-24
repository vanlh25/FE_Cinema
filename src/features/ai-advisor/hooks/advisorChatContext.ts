import { createContext, use } from 'react';
import type { IChatMessage } from '../types/aiAdvisor.types';

// Trạng thái hội thoại dùng chung cho khung chat nổi và trang trợ lý
export interface IAdvisorChat {
  messages: readonly IChatMessage[];
  // Câu đang chờ trả lời hoặc vừa gửi lỗi
  pendingQuestion: string | null;
  isSending: boolean;
  errorMessage: string | null;
  send: (message: string) => void;
  retry: () => void;
  reset: () => void;
}

export const AdvisorChatContext = createContext<IAdvisorChat | null>(null);

/** Đọc hội thoại hiện tại từ AdvisorChatProvider. */
export function useAdvisorChat(): IAdvisorChat {
  const value = use(AdvisorChatContext);
  if (!value) throw new Error('useAdvisorChat phải nằm trong AdvisorChatProvider.');
  return value;
}
