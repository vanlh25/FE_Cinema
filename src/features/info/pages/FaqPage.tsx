import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FAQ_ITEMS } from '../content/infoPages';

/** Câu hỏi thường gặp, bấm vào câu hỏi để mở câu trả lời. */
export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Câu hỏi thường gặp</h1>
      <div className="mt-6 divide-y divide-app-border border-y border-app-border">
        {FAQ_ITEMS.map((item) => (
          // Thẻ details có sẵn hỗ trợ bàn phím và tìm kiếm trong trang.
          <details key={item.question} className="group py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-sm font-semibold focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown className="h-4 w-4 shrink-0 text-app-muted transition-transform duration-150 group-open:rotate-180" strokeWidth={1.75} aria-hidden="true" />
            </summary>
            <p className="pb-4 leading-relaxed text-app-secondary">{item.answer}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-sm text-app-secondary">
        Chưa tìm thấy câu trả lời? <Link to="/contact" className="font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Liên hệ rạp</Link>
      </p>
    </div>
  );
}
