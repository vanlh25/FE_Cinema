import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { cn } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { STAR_VALUES } from '../../../shared/components/RatingStars';
import { deleteMyReview, MAX_COMMENT_LENGTH, reviewsKey, saveMyReview, type MyReview } from '../services/reviewsApi';

// Bắt buộc chọn sao, nhận xét thì tùy khách.
const schema = z.object({
  rating: z.number().min(1, 'Chọn số sao bạn muốn chấm.').max(5),
  comment: z.string().trim().max(MAX_COMMENT_LENGTH, `Nhận xét tối đa ${MAX_COMMENT_LENGTH} ký tự.`),
});

/** Form đánh giá của khách đã xem phim; có bài rồi thì mở sẵn để sửa. */
export function MyReviewForm({ movieId, review }: { movieId: number; review: MyReview['review'] }) {
  const client = useQueryClient();
  const { register, handleSubmit, setValue, watch, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { rating: review?.rating ?? 0, comment: review?.comment ?? '' },
  });
  const rating = watch('rating');
  // Điểm trung bình, danh sách và bài của khách đều đổi theo.
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: reviewsKey(movieId) }),
    client.invalidateQueries({ queryKey: ['movie-detail', movieId] }),
  ]);
  const save = useMutation({ mutationFn: (values: z.infer<typeof schema>) => saveMyReview(movieId, values), onSuccess: refresh });
  const remove = useMutation({ mutationFn: () => deleteMyReview(movieId), onSuccess: refresh });
  const isWorking = save.isPending || remove.isPending;
  const error = save.error ?? remove.error;

  return (
    <form
      aria-label="Đánh giá của bạn"
      onSubmit={(event) => void handleSubmit((values) => save.mutate(values))(event)}
      className="space-y-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-5"
    >
      <h3 className="font-semibold">{review ? 'Đánh giá của bạn' : 'Bạn thấy phim thế nào?'}</h3>
      {review?.isHidden && <p className="text-sm text-surface-warning-text">Đánh giá này đang được ẩn vì chưa phù hợp với quy định.</p>}
      {/* Nhóm nút chọn thật để dùng được phím mũi tên. */}
      <fieldset disabled={isWorking}>
        <legend className="sr-only">Số sao</legend>
        <div className="flex gap-1">
          {STAR_VALUES.map((value) => (
            <label key={value} className="cursor-pointer rounded-lg p-1 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand">
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setValue('rating', value, { shouldDirty: true, shouldValidate: true })}
                className="sr-only"
              />
              <span className="sr-only">{value} sao</span>
              <Star className={cn('h-8 w-8', value <= rating ? 'fill-vip text-vip' : 'text-app-border-strong')} strokeWidth={1.75} aria-hidden="true" />
            </label>
          ))}
        </div>
        {errors.rating && <p role="alert" className="mt-1 text-sm text-surface-danger-text">{errors.rating.message}</p>}
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nhận xét (không bắt buộc)
        <textarea
          rows={3}
          maxLength={MAX_COMMENT_LENGTH}
          disabled={isWorking}
          className="w-full rounded-lg border border-app-border-strong bg-app-surface p-3 text-sm font-normal focus-visible:outline-brand"
          {...register('comment')}
        />
      </label>
      {errors.comment && <p role="alert" className="text-sm text-surface-danger-text">{errors.comment.message}</p>}
      {error && <p role="alert" className="text-sm text-surface-danger-text">{error.message}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isWorking || !isDirty} isLoading={save.isPending}>{review ? 'Lưu thay đổi' : 'Gửi đánh giá'}</Button>
        {/* Bài đang bị ẩn không xóa được, máy chủ cũng chặn. */}
        {review && !review.isHidden && <Button variant="ghost" disabled={isWorking} isLoading={remove.isPending} onClick={() => remove.mutate()}>Xóa đánh giá</Button>}
      </div>
    </form>
  );
}
