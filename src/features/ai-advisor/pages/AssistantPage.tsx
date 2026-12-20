import { Button } from '../../../shared/components/Button';
import AdvisorChatView from '../components/AdvisorChatView';
import { useAdvisorChat } from '../hooks/advisorChatContext';

/** Trang trợ lý phim toàn màn hình. */
export default function AssistantPage() {
  const { messages, reset } = useAdvisorChat();

  return (
    <div className="mx-auto flex h-[calc(100dvh-68px)] min-h-[28rem] w-full max-w-3xl flex-col px-4 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-app-text">Trợ lý phim</h1>
          <p className="text-sm text-app-muted">Gợi ý phim và suất chiếu đang mở bán. Câu trả lời có thể chưa chính xác hoàn toàn.</p>
        </div>
        {messages.length > 0 && (
          <Button variant="outline" size="sm" onClick={reset}>Cuộc trò chuyện mới</Button>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-app-border bg-app-bg">
        <AdvisorChatView />
      </div>
    </div>
  );
}
