import { useSearchParams } from 'react-router-dom';
import { parsePublicId } from '../../../shared/utils/publicSchedule';

/** Trang là dữ liệu điều hướng, không lưu bản sao trong state cục bộ. */
export function useAccountPageNumber() {
  const [params] = useSearchParams();
  return parsePublicId(params.get('page')) ?? 1;
}
