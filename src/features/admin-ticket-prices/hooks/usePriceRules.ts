import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addHoliday, fetchPriceRules, removeHoliday, savePriceRules } from '../services/priceRulesService';
import type { PriceRules } from '../types/priceRules.types';

const PRICE_RULES_KEY = ['admin-price-rules'] as const;

/** Tải và lưu quy tắc giá; báo lại bằng câu ngắn khi thao tác xong. */
export function usePriceRules(onDone: (message: string) => void) {
  const client = useQueryClient();
  const rules = useQuery({ queryKey: PRICE_RULES_KEY, queryFn: ({ signal }) => fetchPriceRules(signal) });
  const save = useMutation({
    mutationFn: savePriceRules,
    onSuccess: (saved: PriceRules) => {
      // Máy chủ trả bộ quy tắc mới nên không cần tải lại.
      client.setQueryData(PRICE_RULES_KEY, saved);
      onDone('Đã lưu phụ thu và khung giờ. Đơn đã tạo giữ nguyên giá cũ.');
    },
  });
  // Ngày lễ lưu ngay từng dòng, tách khỏi form phụ thu để không mất phần đang gõ.
  const refresh = () => client.invalidateQueries({ queryKey: PRICE_RULES_KEY });
  const add = useMutation({
    mutationFn: addHoliday,
    onSuccess: async (saved) => { await refresh(); onDone(`Đã thêm ngày lễ ${saved.name}.`); },
  });
  const remove = useMutation({
    mutationFn: removeHoliday,
    onSuccess: async () => { await refresh(); onDone('Đã xóa ngày lễ.'); },
  });
  return { rules, save, add, remove };
}
