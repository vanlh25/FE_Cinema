import type { PublicCinema } from '../types/showtimes.types';

// Nhóm cho rạp chưa được nhập tỉnh thành.
const OTHER_CITY = 'Khu vực khác';

/** Các lựa chọn rạp trong thẻ select, gom theo tỉnh thành để dễ tìm. */
export function CinemaOptions({ cinemas }: { cinemas: PublicCinema[] }) {
  // Map giữ rạp theo từng tỉnh thành.
  const byCity = new Map<string, PublicCinema[]>();
  for (const cinema of cinemas) {
    const city = cinema.city ?? OTHER_CITY;
    byCity.set(city, [...(byCity.get(city) ?? []), cinema]);
  }
  // Sắp tên theo bảng chữ cái tiếng Việt.
  const groups = [...byCity.entries()].sort(([a], [b]) => a.localeCompare(b, 'vi'));
  return groups.map(([city, items]) => (
    <optgroup key={city} label={city}>
      {items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </optgroup>
  ));
}
