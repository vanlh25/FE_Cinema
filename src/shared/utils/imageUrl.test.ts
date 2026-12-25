import { describe, expect, it } from 'vitest';
import { resizeImage } from './imageUrl';

describe('resizeImage', () => {
  it('chèn kích thước cho ảnh Cloudinary', () => {
    expect(resizeImage('https://res.cloudinary.com/demo/image/upload/v1/phim.jpg', 480))
      .toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_480/v1/phim.jpg');
  });

  it('giữ nguyên ảnh ở nơi khác', () => {
    expect(resizeImage('https://example.com/image/upload/a.jpg', 480)).toBe('https://example.com/image/upload/a.jpg');
  });
});
