import type { UseFormRegisterReturn } from 'react-hook-form';
import { LANGUAGE_LABELS } from '../../showtimes/types/showtimes.types';

// Dùng chung cho form một suất và form tạo hàng loạt.
interface LanguageVersionFieldProps {
  id: string;
  registration: UseFormRegisterReturn<'languageVersion'>;
  className: string;
}

/** Chọn phụ đề hoặc lồng tiếng; để mặc định thì hệ thống chọn theo ngôn ngữ của phim. */
export function LanguageVersionField({ id, registration, className }: LanguageVersionFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-app-text">
        Phụ đề, lồng tiếng
      </label>
      <select id={id} {...registration} className={className}>
        <option value="">Theo ngôn ngữ của phim</option>
        {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
    </div>
  );
}
