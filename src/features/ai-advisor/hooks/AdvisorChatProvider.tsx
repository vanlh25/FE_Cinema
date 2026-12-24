import { useMutation } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useAuth } from '../../../core/auth/useAuth';
import { askAdvisor } from '../services/aiAdvisorService';
import type { IChatMessage } from '../types/aiAdvisor.types';
import { AdvisorChatContext, type IAdvisorChat } from './advisorChatContext';

// Hội thoại gắn với một tài khoản để không lộ sang người đăng nhập sau
interface IConversation {
  ownerId: number | undefined;
  messages: IChatMessage[];
}

/** Giữ hội thoại trong bộ nhớ khi khách chuyển trang; tải lại trang thì xóa. */
export function AdvisorChatProvider({ children }: { children: ReactNode }) {
  // Tài khoản hiện tại
  const { user } = useAuth();
  const [conversation, setConversation] = useState<IConversation>({ ownerId: undefined, messages: [] });
  // Đổi tài khoản thì coi như hội thoại trống
  const messages = conversation.ownerId === user?.id ? conversation.messages : [];

  const mutation = useMutation({
    // Lịch sử đi theo biến của mutation để lần thử lại gửi đúng như lần đầu
    mutationFn: (input: { question: string; history: IChatMessage[]; ownerId: number | undefined }) =>
      askAdvisor(input.question, input.history),
    // Chỉ lưu cặp hỏi - đáp khi thành công
    onSuccess: (answer, input) => {
      const nextId = input.history.length;
      setConversation({
        ownerId: input.ownerId,
        messages: [
          ...input.history,
          { id: nextId, role: 'user', content: input.question, suggestions: [] },
          { id: nextId + 1, role: 'assistant', content: answer.reply, suggestions: answer.suggestions },
        ],
      });
    },
  });

  // Câu hỏi dở dang của tài khoản khác cũng không được hiển thị
  const isOwnRequest = mutation.variables?.ownerId === user?.id;
  const isSending = mutation.isPending && isOwnRequest;
  const hasFailed = mutation.isError && isOwnRequest;

  const value: IAdvisorChat = {
    messages,
    pendingQuestion: isSending || hasFailed ? (mutation.variables?.question ?? null) : null,
    isSending,
    errorMessage: hasFailed ? mutation.error.message : null,
    send: (question) => {
      // Chặn gửi chồng khi câu trước chưa xong
      if (!mutation.isPending) mutation.mutate({ question, history: messages, ownerId: user?.id });
    },
    retry: () => {
      if (mutation.variables) mutation.mutate(mutation.variables);
    },
    reset: () => {
      mutation.reset();
      setConversation({ ownerId: user?.id, messages: [] });
    },
  };

  return <AdvisorChatContext value={value}>{children}</AdvisorChatContext>;
}
