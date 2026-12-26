import { zodResolver } from '@hookform/resolvers/zod';
import { SendHorizontal } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../../shared/components/Button';
import { MAX_MESSAGE_LENGTH } from '../services/aiAdvisorService';

// Câu hỏi không được trống và không quá giới hạn server
const schema = z.object({
  message: z.string().trim().min(1, 'Nhập câu hỏi của bạn.').max(MAX_MESSAGE_LENGTH, `Tối đa ${MAX_MESSAGE_LENGTH} ký tự.`),
});

interface IChatComposerProps {
  isSending: boolean;
  onSend: (message: string) => void;
}

/** Ô nhập câu hỏi, Enter để gửi. */
export function ChatComposer({ isSending, onSend }: IChatComposerProps) {
  const { register, handleSubmit, reset, formState } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { message: '' },
  });

  // Gửi xong thì xóa ô nhập; câu hỏi vẫn hiện trong khung chat
  const submit = handleSubmit(({ message }) => {
    if (isSending) return;
    onSend(message);
    reset();
  });

  return (
    <form onSubmit={(event) => void submit(event)} className="border-t border-app-border bg-app-surface p-3" noValidate>
      <div className="flex gap-2">
        <input
          {...register('message')}
          aria-label="Câu hỏi cho trợ lý phim"
          aria-invalid={Boolean(formState.errors.message)}
          placeholder="Hỏi về phim, suất chiếu, giá vé, ưu đãi, rạp…"
          maxLength={MAX_MESSAGE_LENGTH}
          autoComplete="off"
          className="h-10 min-w-0 flex-1 rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text placeholder:text-app-muted focus-visible:outline-brand"
        />
        <Button type="submit" isLoading={isSending} leftIcon={<SendHorizontal className="h-4 w-4" strokeWidth={1.75} />}>
          Gửi
        </Button>
      </div>
      {formState.errors.message && (
        <p role="alert" className="mt-1.5 text-xs text-brand-text-light">{formState.errors.message.message}</p>
      )}
    </form>
  );
}
