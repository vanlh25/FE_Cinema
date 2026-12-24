import { Link } from 'react-router-dom';
import { INFO_PAGES, type InfoPageContent, type InfoPageKey } from '../content/infoPages';

/** Trang chữ dùng chung cho điều khoản, chính sách vé và bảo mật. */
export default function InfoPage({ page }: { page: InfoPageKey }) {
  // Kiểu chung để đọc mọi trang theo một cách.
  const content: InfoPageContent = INFO_PAGES[page];
  return (
    <article className="mx-auto max-w-3xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{content.title}</h1>
      <p className="mt-4 leading-relaxed text-app-secondary">{content.intro}</p>
      {content.sections.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-3 leading-relaxed text-app-secondary">{paragraph}</p>
          ))}
        </section>
      ))}
      {/* Lối đi tiếp khi trang chưa trả lời đủ. */}
      <p className="mt-10 border-t border-app-border pt-6 text-sm text-app-secondary">
        Bạn còn câu hỏi? Xem <Link to="/faq" className="font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">câu hỏi thường gặp</Link> hoặc <Link to="/contact" className="font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">liên hệ rạp</Link>.
      </p>
    </article>
  );
}
