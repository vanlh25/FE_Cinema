import type { Config } from 'tailwindcss';

// Cấu hình Tailwind CSS quét toàn bộ file HTML và mã nguồn TS/TSX trong src
const config: Config = {
  // Danh sách đường dẫn file để Tailwind sinh ra đúng các class có sử dụng
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Khối theme sẽ được mở rộng bộ Design Tokens ở Giai đoạn 3
  theme: {
    extend: {},
  },
  // Danh sách plugin Tailwind bổ sung (hiện để rỗng giữ cấu hình tối giản)
  plugins: [],
};

// Xuất cấu hình mặc định cho PostCSS / Tailwind CLI sử dụng
export default config;
