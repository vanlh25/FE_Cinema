import { Navigation } from 'lucide-react';
import { Modal } from '../../../shared/components/Modal';
import { directionsUrl, mapEmbedUrl } from '../services/publicCinemasService';

// Rạp cần xem bản đồ; null là đang đóng.
interface CinemaMapModalProps {
  cinema: { name: string; address: string } | null;
  onClose: () => void;
}

/** Bản đồ chỉ tải khi khách mở, để danh sách rạp không phải nạp nhiều khung ngoài. */
export function CinemaMapModal({ cinema, onClose }: CinemaMapModalProps) {
  // Không dựng khung bản đồ khi chưa chọn rạp.
  if (!cinema) return null;
  return (
    <Modal isOpen onClose={onClose} size="lg">
      <Modal.Header title={cinema.name} description={cinema.address} />
      <Modal.Body>
        <iframe
          title={'Bản đồ ' + cinema.name}
          src={mapEmbedUrl(cinema.address)}
          loading="lazy"
          className="h-80 w-full rounded-lg border border-app-border"
        />
      </Modal.Body>
      <Modal.Footer>
        <a
          href={directionsUrl(cinema.address)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-brand"
        >
          <Navigation className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> Chỉ đường
        </a>
      </Modal.Footer>
    </Modal>
  );
}
