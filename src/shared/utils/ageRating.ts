// Phân loại phim theo độ tuổi áp dụng tại Việt Nam, khớp enum của máy chủ.
export const AGE_RATINGS = {
  P: { description: 'Phim dành cho khán giả mọi lứa tuổi.', confirm: null },
  K: {
    description: 'Khán giả dưới 13 tuổi được xem khi đi cùng cha mẹ hoặc người giám hộ.',
    confirm: 'Người xem dưới 13 tuổi sẽ đi cùng cha mẹ hoặc người giám hộ.',
  },
  T13: {
    description: 'Phim dành cho khán giả từ đủ 13 tuổi trở lên.',
    confirm: 'Tất cả người xem đã đủ 13 tuổi.',
  },
  T16: {
    description: 'Phim dành cho khán giả từ đủ 16 tuổi trở lên.',
    confirm: 'Tất cả người xem đã đủ 16 tuổi.',
  },
  T18: {
    description: 'Phim dành cho khán giả từ đủ 18 tuổi trở lên.',
    confirm: 'Tất cả người xem đã đủ 18 tuổi.',
  },
} as const;

// Nhãn hợp lệ suy ra từ bảng trên.
export type AgeRating = keyof typeof AGE_RATINGS;
