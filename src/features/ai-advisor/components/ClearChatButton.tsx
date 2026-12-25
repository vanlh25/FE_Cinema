import { useMutation } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import { useAdvisorChat } from '../hooks/advisorChatContext';

/**
 * Nút xóa cuộc trò chuyện, có hỏi lại trước khi xóa.
 *
 * @param isIconOnly Khung chat nhỏ chỉ đủ chỗ cho biểu tượng
 */
export function ClearChatButton({ isIconOnly = false }: { isIconOnly?: boolean }) {
  const { messages, isSending, clear } = useAdvisorChat();
  const [isAsking, setIsAsking] = useState(false);
  // Xóa xong mới đóng hộp hỏi; lỗi thì giữ lại để thử tiếp
  const remove = useMutation({ mutationFn: clear, onSuccess: () => setIsAsking(false) });

  // Chưa có gì để xóa và cũng không đang mở hộp hỏi
  if (messages.length === 0 && !isAsking) return null;

  const ask = () => {
    remove.reset();
    setIsAsking(true);
  };
  return (
    <>
      {isIconOnly ? (
        <button type="button" onClick={ask} disabled={isSending} aria-label="Xóa cuộc trò chuyện" className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-app-muted hover:bg-app-subtle hover:text-app-text focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50">
          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      ) : (
        <Button variant="outline" size="sm" disabled={isSending} onClick={ask} leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.75} />}>Xóa cuộc trò chuyện</Button>
      )}
      <Modal isOpen={isAsking} onClose={() => !remove.isPending && setIsAsking(false)} size="sm">
        <Modal.Header title="Xóa cuộc trò chuyện?" />
        <Modal.Body>
          <p className="text-sm text-app-secondary">Các câu hỏi và câu trả lời sẽ mất hẳn. Số lượt hỏi trong ngày không thay đổi.</p>
          {remove.isError && <p role="alert" className="mt-3 text-sm text-surface-danger-text">{remove.error.message}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" disabled={remove.isPending} onClick={() => setIsAsking(false)}>Giữ lại</Button>
          <Button variant="danger" isLoading={remove.isPending} onClick={() => remove.mutate()}>Xóa</Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
