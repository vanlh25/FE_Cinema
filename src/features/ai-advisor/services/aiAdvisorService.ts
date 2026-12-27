import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { IAdvisorReply, IChatTurn, ISavedChat } from '../types/aiAdvisor.types';

// Model trả lời lâu hơn API thường nên nới timeout riêng cho lời gọi này
const ADVISOR_TIMEOUT_MS = 65_000;
// Khớp giới hạn của ChatRequestDto bên Backend
export const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_ITEMS = 10;
const MAX_HISTORY_CONTENT_LENGTH = 2000;

/** Cuộc trò chuyện đã lưu của tài khoản đang đăng nhập. */
export async function fetchSavedChat(signal: AbortSignal) {
  const { data } = await httpClient.get<IApiResponse<ISavedChat>>('/ai-advisor/conversation', { signal });
  return unwrapApiData(data);
}

/** Xóa hẳn cuộc trò chuyện trên máy chủ; số lượt hỏi trong ngày không đổi. */
export async function deleteSavedChat() {
  const { data } = await httpClient.delete<IApiResponse<null>>('/ai-advisor/conversation');
  return unwrapApiData(data);
}

/** Gửi câu hỏi kèm vài lượt gần nhất cho trợ lý phim. */
export async function askAdvisor(message: string, history: readonly IChatTurn[]) {
  // Chỉ gửi vai trò và nội dung, cắt theo giới hạn server cho phép
  const recent = history
    .slice(-MAX_HISTORY_ITEMS)
    .map(({ role, content }) => ({ role, content: content.slice(0, MAX_HISTORY_CONTENT_LENGTH) }));
  // Lỗi được interceptor chuẩn hóa thành AppApiError
  const { data } = await httpClient.post<IApiResponse<IAdvisorReply>>(
    '/ai-advisor/chat',
    { message, history: recent },
    { timeout: ADVISOR_TIMEOUT_MS },
  );
  return unwrapApiData(data);
}
