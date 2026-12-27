import { useAuth } from '../../../core/auth/useAuth';
import AdvisorChatView from '../components/AdvisorChatView';
import { ClearChatButton } from '../components/ClearChatButton';

/** Trang trợ lý phim toàn màn hình. */
export default function AssistantPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto flex h-[calc(100dvh-68px)] min-h-[28rem] w-full max-w-3xl flex-col px-4 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-app-text">Trợ lý phim</h1>
          <p className="text-sm text-app-muted">Gợi ý phim và suất chiếu đang mở bán. Câu trả lời có thể chưa chính xác hoàn toàn.</p>
          {/* Chỉ tài khoản mới được lưu, khách tải lại trang là mất. */}
          {user && <p className="mt-0.5 text-sm text-app-muted">Cuộc trò chuyện được lưu 24 giờ kể từ câu hỏi đầu tiên.</p>}
        </div>
        <ClearChatButton />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-app-border bg-app-bg">
        <AdvisorChatView />
      </div>
    </div>
  );
}
