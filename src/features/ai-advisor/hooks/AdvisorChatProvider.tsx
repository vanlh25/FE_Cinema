import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState, type ReactNode } from 'react';
import { useAuth } from '../../../core/auth/useAuth';
import { askAdvisor, deleteSavedChat, fetchSavedChat } from '../services/aiAdvisorService';
import type { IChatMessage, ISavedChat } from '../types/aiAdvisor.types';
import { AdvisorChatContext, type IAdvisorChat } from './advisorChatContext';

// Cuộc trò chuyện trống dùng khi chưa hỏi hoặc vừa xóa.
const EMPTY_CHAT: ISavedChat = { messages: [], expiresAt: null };
// Mỗi tài khoản một ô cache riêng để không lộ sang người đăng nhập sau.
const savedChatKey = (userId: number | undefined) => ['advisor-chat', userId];

/**
 * Giữ hội thoại dùng chung cho khung chat nhỏ và trang trợ lý.
 * Tài khoản đăng nhập đọc từ máy chủ; khách vãng lai chỉ giữ trong bộ nhớ, tải lại trang thì mất.
 */
export function AdvisorChatProvider({ children }: { children: ReactNode }) {
  // Tài khoản hiện tại
  const { user } = useAuth();
  const userId = user?.id;
  const client = useQueryClient();
  // Chưa mở khung chat lần nào thì không gọi máy chủ
  const [hasOpened, setHasOpened] = useState(false);
  // Hội thoại của khách chưa đăng nhập
  const [guestMessages, setGuestMessages] = useState<IChatMessage[]>([]);

  const saved = useQuery({
    queryKey: savedChatKey(userId),
    queryFn: ({ signal }) => fetchSavedChat(signal),
    enabled: hasOpened && userId !== undefined,
  });
  const messages = userId === undefined ? guestMessages : (saved.data?.messages ?? []);

  const mutation = useMutation({
    // Lịch sử đi theo biến của mutation để lần thử lại gửi đúng như lần đầu
    mutationFn: (input: { question: string; history: IChatMessage[]; ownerId: number | undefined }) =>
      askAdvisor(input.question, input.history),
    // Chỉ lưu cặp hỏi - đáp khi thành công
    onSuccess: async (answer, input) => {
      // Mã tạm lớn hơn mọi mã đang có nên không trùng với tin máy chủ đã lưu
      const nextId = Math.max(0, ...input.history.map((item) => item.id)) + 1;
      const next: IChatMessage[] = [
        ...input.history,
        { id: nextId, role: 'user', content: input.question, suggestions: [] },
        { id: nextId + 1, role: 'assistant', content: answer.reply, suggestions: answer.suggestions },
      ];
      if (input.ownerId === undefined) {
        setGuestMessages(next);
        return;
      }
      // Lần tải nền bắt đầu trước câu trả lời có thể ghi đè bằng bản cũ nên phải dừng lại
      await client.cancelQueries({ queryKey: savedChatKey(input.ownerId) });
      client.setQueryData<ISavedChat>(savedChatKey(input.ownerId), (current) => ({ ...(current ?? EMPTY_CHAT), messages: next }));
    },
  });

  // Câu hỏi dở dang của tài khoản khác không được hiển thị
  const isOwnRequest = mutation.variables?.ownerId === userId;
  const isSending = mutation.isPending && isOwnRequest;
  const hasFailed = mutation.isError && isOwnRequest;

  // Giữ nguyên tham chiếu để khung chat chỉ gọi một lần khi mở
  const open = useCallback(() => setHasOpened(true), []);

  const value: IAdvisorChat = {
    messages,
    pendingQuestion: isSending || hasFailed ? (mutation.variables?.question ?? null) : null,
    isSending,
    errorMessage: hasFailed ? mutation.error.message : null,
    isLoadingChat: userId !== undefined && saved.isPending,
    // Đã có tin nhắn trên màn hình thì lần tải nền hỏng không che chúng đi
    loadError: saved.isError && !saved.data ? saved.error.message : null,
    reloadChat: () => void saved.refetch(),
    open,
    send: (question) => {
      // Chặn gửi chồng khi câu trước chưa xong
      if (!mutation.isPending) mutation.mutate({ question, history: messages, ownerId: userId });
    },
    retry: () => {
      if (mutation.variables) mutation.mutate(mutation.variables);
    },
    clear: async () => {
      if (userId === undefined) {
        setGuestMessages([]);
      } else {
        await deleteSavedChat();
        await client.cancelQueries({ queryKey: savedChatKey(userId) });
        client.setQueryData(savedChatKey(userId), EMPTY_CHAT);
      }
      // Bỏ luôn câu đang báo lỗi của cuộc trò chuyện cũ
      mutation.reset();
    },
  };

  return <AdvisorChatContext value={value}>{children}</AdvisorChatContext>;
}
