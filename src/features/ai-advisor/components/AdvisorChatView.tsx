import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { EUserRole } from '../../../core/types/auth.types';
import { cn } from '../../../core/utils/formatters';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { useAdvisorChat } from '../hooks/advisorChatContext';
import { ChatComposer } from './ChatComposer';
import { SuggestionCard } from './SuggestionCard';

// Câu mẫu giúp khách bắt đầu nhanh
const SAMPLE_QUESTIONS = [
  'Tối nay có phim gì đáng xem?',
  'Phim nào hợp đi xem cùng gia đình?',
  'Sắp tới có phim mới nào?',
];

/** Nội dung chat dùng chung cho khung nổi và trang toàn màn hình. */
export default function AdvisorChatView() {
  const { user, isAuthenticated } = useAuth();
  const { pathname, search } = useLocation();
  const { messages, pendingQuestion, isSending, errorMessage, send, retry } = useAdvisorChat();
  // Khung tin nhắn để tự cuộn khi có nội dung mới
  const listRef = useRef<HTMLDivElement>(null);
  const canBook = user?.role === EUserRole.CUSTOMER;

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // Đang chờ hoặc lỗi thì xuống cuối; có câu trả lời thì đưa câu hỏi gần nhất lên đầu để đọc từ đầu
    const questions = list.querySelectorAll<HTMLElement>('[data-question]');
    const lastQuestion = questions[questions.length - 1];
    list.scrollTop = isSending || errorMessage || !lastQuestion ? list.scrollHeight : lastQuestion.offsetTop - 12;
  }, [messages.length, isSending, errorMessage]);

  // Trợ lý chỉ phục vụ tài khoản đã đăng nhập
  if (!isAuthenticated) {
    return (
      <EmptyState
        className="m-3"
        title="Đăng nhập để hỏi trợ lý phim"
        description="Bạn sẽ quay lại đúng trang này sau khi đăng nhập."
        action={
          <Link to="/login" state={{ from: pathname + search }} className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">
            Đăng nhập
          </Link>
        }
      />
    );
  }

  const isEmpty = messages.length === 0 && pendingQuestion === null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Vùng tin nhắn tự cuộn, được đọc lên khi có nội dung mới */}
      <div ref={listRef} className="relative min-h-0 flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
        {isEmpty && (
          <div className="py-4 text-center">
            <p className="text-sm text-app-secondary">Bạn muốn xem gì hôm nay?</p>
            <ul className="mt-3 flex flex-col items-center gap-2">
              {SAMPLE_QUESTIONS.map((question) => (
                <li key={question}>
                  <button type="button" onClick={() => send(question)} className="cursor-pointer rounded-lg border border-app-border-strong bg-app-surface px-3 py-2 text-sm text-app-text hover:border-brand focus-visible:outline-brand">
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} data-question={message.role === 'user' ? true : undefined}>
            <p
              className={cn(
                'w-fit max-w-[85%] whitespace-pre-line break-words rounded-xl px-3 py-2 text-sm',
                message.role === 'user' ? 'ml-auto bg-brand text-white' : 'bg-app-subtle text-app-text',
              )}
            >
              {message.content}
            </p>
            {message.suggestions.length > 0 && (
              <ul className="mt-2 space-y-2">
                {message.suggestions.map((movie) => (
                  <SuggestionCard key={movie.movieId} movie={movie} canBook={canBook} />
                ))}
              </ul>
            )}
          </div>
        ))}

        {/* Câu vừa gửi trong lúc chờ hoặc khi lỗi */}
        {pendingQuestion !== null && (
          <p className="ml-auto w-fit max-w-[85%] break-words rounded-xl bg-brand px-3 py-2 text-sm text-white">{pendingQuestion}</p>
        )}
        {isSending && (
          <p role="status" className="w-fit rounded-xl bg-app-subtle px-3 py-2 text-sm text-app-muted motion-safe:animate-pulse">Đang tìm phim cho bạn…</p>
        )}
        {errorMessage && <ErrorState title="Chưa trả lời được" message={errorMessage} onRetry={retry} />}
      </div>
      <ChatComposer isSending={isSending} onSend={send} />
    </div>
  );
}
