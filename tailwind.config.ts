import type { Config } from 'tailwindcss';

// Cấu hình Tailwind CSS ánh xạ trực tiếp toàn bộ Design Tokens sang utility class chuẩn
const config: Config = {
  // Danh sách đường dẫn file để Tailwind quét và sinh đúng các class được dùng
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Mở rộng bộ màu, font chữ và bo góc theo tài liệu DESIGN_SYSTEM.md
  theme: {
    extend: {
      // Khai báo 2 bộ font chữ tự host cho tiếng Việt và dữ liệu số/mã kỹ thuật
      fontFamily: {
        // Font chính dùng cho toàn bộ tiêu đề, nội dung, nút bấm và nhãn form
        sans: ['var(--font-sans)'],
        // Font monospace dùng cho giờ chiếu, mã ghế, giá tiền, đồng hồ đếm ngược
        mono: ['var(--font-mono)'],
      },
      // Khai báo toàn bộ bảng màu semantic (cấm hardcode mã hex rời rạc trong component)
      colors: {
        // Nhóm màu khu vực Khách hàng (Cinema Dark Mode — Obsidian trung tính)
        cinema: {
          bg: 'rgb(var(--cinema-bg-rgb) / <alpha-value>)',
          surface: 'rgb(var(--cinema-surface-rgb) / <alpha-value>)',
          elevated: 'rgb(var(--cinema-surface-elevated-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--cinema-surface-subtle-rgb) / <alpha-value>)',
          border: 'rgb(var(--cinema-border-rgb) / <alpha-value>)',
          'border-strong': 'rgb(var(--cinema-border-strong-rgb) / <alpha-value>)',
          text: 'rgb(var(--cinema-text-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--cinema-text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--cinema-text-muted-rgb) / <alpha-value>)',
        },
        // Nhóm màu khu vực Nhân viên & Quản trị (Clean Light Mode)
        admin: {
          bg: 'rgb(var(--admin-bg-rgb) / <alpha-value>)',
          surface: 'rgb(var(--admin-surface-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--admin-surface-subtle-rgb) / <alpha-value>)',
          border: 'rgb(var(--admin-border-rgb) / <alpha-value>)',
          'border-strong': 'rgb(var(--admin-border-strong-rgb) / <alpha-value>)',
          text: 'rgb(var(--admin-text-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--admin-text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--admin-text-muted-rgb) / <alpha-value>)',
        },
        // Nhóm màu ngữ cảnh tự động đổi theo data-surface="cinema" hoặc data-surface="ops"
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
          'success-bg': 'var(--surface-success-bg)',
          'success-text': 'var(--surface-success-text)',
          'warning-bg': 'var(--surface-warning-bg)',
          'warning-text': 'var(--surface-warning-text)',
          'danger-bg': 'var(--surface-danger-bg)',
          'danger-text': 'var(--surface-danger-text)',
          'info-bg': 'var(--surface-info-bg)',
          'info-text': 'var(--surface-info-text)',
        },
        // Màu nhấn thương hiệu duy nhất: Đỏ điện ảnh (Cinema Crimson)
        brand: {
          DEFAULT: 'rgb(var(--brand-primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--brand-hover-rgb) / <alpha-value>)',
          active: 'rgb(var(--brand-active-rgb) / <alpha-value>)',
          'soft-dark': 'var(--brand-soft-dark)',
          'text-dark': 'var(--brand-text-dark)',
          'soft-light': 'var(--brand-soft-light)',
          'text-light': 'var(--brand-text-light)',
        },
        // Màu Vàng Amber dành riêng cho điểm đánh giá sao, hạng thành viên & ghế VIP
        vip: {
          DEFAULT: 'rgb(var(--vip-gold-rgb) / <alpha-value>)',
          'text-dark': 'var(--vip-text-dark)',
          'soft-dark': 'var(--vip-soft-dark)',
          'text-light': 'var(--vip-text-light)',
          'soft-light': 'var(--vip-soft-light)',
        },
        // 6 nhóm Semantic Tokens riêng cho sơ đồ ghế phòng chiếu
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
          'couple-border': 'var(--seat-couple-border)',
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
        },
      },
      // Định nghĩa bóng đổ tinh tế đồng màu với nền tối & nền sáng
      boxShadow: {
        'cinema-card': '0 10px 28px -12px rgba(0, 0, 0, 0.55)',
        'admin-card': '0 1px 2px 0 rgba(18, 18, 23, 0.05), 0 1px 3px 0 rgba(18, 18, 23, 0.04)',
      },
    },
  },
  // Giữ danh sách plugin rỗng để tối ưu tốc độ biên dịch CSS
  plugins: [],
};

// Xuất cấu hình Tailwind mặc định cho PostCSS và Vite sử dụng
export default config;
