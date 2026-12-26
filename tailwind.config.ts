import type { Config } from 'tailwindcss';

// Cấu hình Tailwind CSS ánh xạ trực tiếp bộ Design Tokens Gu A (Light-First + Đỏ Thuần Điện Ảnh)
const config: Config = {
  // Danh sách đường dẫn file để Tailwind quét và sinh đúng các class được dùng
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Mở rộng bộ màu, font chữ và bóng đổ theo tài liệu DESIGN_SYSTEM.md
  theme: {
    extend: {
      // Đồng bộ duy nhất 1 bộ font chữ cho cả văn bản và dữ liệu số/mã
      fontFamily: {
        // Font chính dùng cho toàn bộ tiêu đề, nội dung, nút bấm và nhãn form
        sans: ['var(--font-sans)'],
        // Dùng chung font chính để đồng bộ hiển thị số liệu, giờ chiếu, mã ghế, giá tiền
        mono: ['var(--font-sans)'],
      },
      // Khai báo toàn bộ bảng màu semantic (cấm hardcode mã hex rời rạc trong component)
      colors: {
        // Nhóm màu Light-First chính dùng thống nhất toàn ứng dụng (Khách hàng, Staff & Admin)
        app: {
          bg: 'rgb(var(--app-bg-rgb) / <alpha-value>)',
          surface: 'rgb(var(--app-surface-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--app-subtle-rgb) / <alpha-value>)',
          border: 'rgb(var(--app-border-rgb) / <alpha-value>)',
          'border-strong': 'rgb(var(--app-border-strong-rgb) / <alpha-value>)',
          text: 'rgb(var(--app-text-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--app-text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--app-text-muted-rgb) / <alpha-value>)',
        },
        // Nhóm màu tối điện ảnh Midnight Slate CHỈ dùng cho Hero Banner/Trailer & Khung Phòng chiếu Sơ đồ ghế
        theater: {
          bg: 'rgb(var(--theater-bg-rgb) / <alpha-value>)',
          surface: 'rgb(var(--theater-surface-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--theater-subtle-rgb) / <alpha-value>)',
          border: 'rgb(var(--theater-border-rgb) / <alpha-value>)',
          'border-strong': 'rgb(var(--theater-border-strong-rgb) / <alpha-value>)',
          text: 'rgb(var(--theater-text-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--theater-text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--theater-text-muted-rgb) / <alpha-value>)',
        },
        // Nhóm màu ngữ cảnh tự động đổi theo data-surface="light" hoặc data-surface="theater"
        surface: {
          bg: 'var(--surface-bg)',
          card: 'var(--surface-card)',
          elevated: 'var(--surface-elevated)',
          subtle: 'var(--surface-subtle)',
          border: 'var(--surface-border)',
          'border-strong': 'var(--surface-border-strong)',
          text: 'var(--surface-text)',
          secondary: 'var(--surface-text-secondary)',
          muted: 'var(--surface-text-muted)',
          'brand-soft': 'var(--surface-brand-soft)',
          'brand-text': 'var(--surface-brand-text)',
          'vip-soft': 'var(--surface-vip-soft)',
          'vip-text': 'var(--surface-vip-text)',
          'couple-soft': 'var(--surface-couple-soft)',
          'couple-text': 'var(--surface-couple-text)',
          'success-bg': 'var(--surface-success-bg)',
          'success-text': 'rgb(var(--surface-success-text-rgb) / <alpha-value>)',
          'warning-bg': 'var(--surface-warning-bg)',
          'warning-text': 'rgb(var(--surface-warning-text-rgb) / <alpha-value>)',
          'danger-bg': 'var(--surface-danger-bg)',
          'danger-text': 'rgb(var(--surface-danger-text-rgb) / <alpha-value>)',
          'info-bg': 'var(--surface-info-bg)',
          'info-text': 'rgb(var(--surface-info-text-rgb) / <alpha-value>)',
        },
        // Màu nhấn thương hiệu duy nhất: Đỏ Thuần Điện Ảnh (#DC2626)
        brand: {
          DEFAULT: 'rgb(var(--brand-primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--brand-hover-rgb) / <alpha-value>)',
          active: 'rgb(var(--brand-active-rgb) / <alpha-value>)',
          'soft-light': 'var(--brand-soft-light)',
          'text-light': 'var(--brand-text-light)',
          'soft-dark': 'var(--brand-soft-dark)',
          'text-dark': 'var(--brand-text-dark)',
        },
        // Màu Vàng Amber dành riêng cho điểm sao đánh giá & Ghế VIP
        vip: {
          DEFAULT: 'rgb(var(--vip-gold-rgb) / <alpha-value>)',
          deep: 'var(--vip-gold-deep)',
          'soft-light': 'var(--vip-soft-light)',
          'text-light': 'var(--vip-text-light)',
          'soft-dark': 'var(--vip-soft-dark)',
          'text-dark': 'var(--vip-text-dark)',
        },
        // 6 nhóm Semantic Tokens riêng cho Sơ đồ ghế trên khung phòng chiếu #0F172A
        seat: {
          'standard-fill': 'var(--seat-standard-fill)',
          'standard-border': 'var(--seat-standard-border)',
          'standard-hover-fill': 'var(--seat-standard-hover-fill)',
          'standard-hover-border': 'var(--seat-standard-hover-border)',
          'standard-text': 'var(--seat-standard-text)',
          'vip-fill': 'var(--seat-vip-fill)',
          'vip-border': 'var(--seat-vip-border)',
          'vip-hover-fill': 'var(--seat-vip-hover-fill)',
          'vip-hover-border': 'var(--seat-vip-hover-border)',
          'vip-text': 'var(--seat-vip-text)',
          'couple-fill': 'var(--seat-couple-fill)',
          'couple-border': 'rgb(var(--seat-couple-border-rgb) / <alpha-value>)',
          'couple-hover-fill': 'var(--seat-couple-hover-fill)',
          'couple-hover-border': 'var(--seat-couple-hover-border)',
          'couple-text': 'var(--seat-couple-text)',
          'selected-fill': 'var(--seat-selected-fill)',
          'selected-border': 'var(--seat-selected-border)',
          'selected-text': 'var(--seat-selected-text)',
          'held-fill': 'var(--seat-held-fill)',
          'held-border': 'var(--seat-held-border)',
          'held-text': 'var(--seat-held-text)',
          'sold-fill': 'var(--seat-sold-fill)',
          'sold-border': 'var(--seat-sold-border)',
          'sold-text': 'var(--seat-sold-text)',
          'maintenance-fill': 'var(--seat-maintenance-fill)',
          'maintenance-border': 'var(--seat-maintenance-border)',
          'maintenance-text': 'var(--seat-maintenance-text)',
        },
      },
      // Bóng đổ nhẹ nhàng chuẩn bề mặt sáng & hộp thoại nổi
      boxShadow: {
        'app-card':
          '0 1px 2px 0 rgba(15, 23, 42, 0.05), 0 1px 3px 0 rgba(15, 23, 42, 0.04)',
        'app-elevated':
          '0 12px 32px -12px rgba(15, 23, 42, 0.18), 0 4px 12px -4px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  // Giữ danh sách plugin rỗng để tối ưu tốc độ biên dịch CSS
  plugins: [],
};

// Xuất cấu hình Tailwind mặc định cho PostCSS và Vite sử dụng
export default config;
