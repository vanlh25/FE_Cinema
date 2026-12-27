import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../core/auth/useAuth';
import { fetchPersonalPromotions, personalPromotionsKey } from '../services/publicPromotionsService';
import { PromotionOfferCard } from './PromotionOfferCard';

/** Mã tặng riêng của khách đang đăng nhập; không có thì ẩn cả khối. */
export function PersonalPromotions() {
  const { user } = useAuth();
  const promotions = useQuery({
    queryKey: personalPromotionsKey(user?.id),
    queryFn: ({ signal }) => fetchPersonalPromotions(signal),
    enabled: Boolean(user),
  });
  // Lỗi ở phần quà riêng không che danh sách ưu đãi chung bên dưới.
  if (!promotions.data?.length) return null;
  return (
    <section aria-labelledby="personal-promotions" className="space-y-3">
      <h2 id="personal-promotions" className="text-xl font-semibold">Dành riêng cho bạn</h2>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {promotions.data.map((item) => (
          // Mã riêng dùng cho mọi phim, mọi rạp và chỉ một lần.
          <PromotionOfferCard key={item.id} promotion={{ ...item, movieId: null, movie: null, remainingUsage: null, minOrderAmount: null, weekdays: null, cinemaIds: null }} />
        ))}
      </div>
    </section>
  );
}
