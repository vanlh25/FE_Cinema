import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Banner } from '../../news/services/newsApi';
import type { IHomeMovie } from '../types/home.types';
import { HomeHero } from './HomeHero';

const fallbackMovie: IHomeMovie = {
  id: 1,
  title: 'Phim Bán Chạy',
  genre: 'Hành động',
  durationMinutes: 120,
  director: 'Đạo diễn A',
  cast: 'Diễn viên A',
  posterUrl: 'https://img/best.jpg',
  trailerUrl: null,
  releaseDate: '2026-12-01',
  description: 'Mô tả phim bán chạy.',
  language: 'Tiếng Anh',
  ageRating: 'T13',
  status: 'NOW_SHOWING',
};

const banners: Banner[] = [
  {
    id: 10,
    title: 'Bom tấn tuần này',
    imageUrl: null,
    linkUrl: null,
    movieId: 2,
    movie: {
      id: 2,
      title: 'Dune 3',
      description: 'Hành trình sa mạc mới.',
      posterUrl: 'https://img/dune.jpg',
      status: 'NOW_SHOWING',
      genre: 'Viễn tưởng',
      durationMinutes: 155,
      ageRating: 'T13',
    },
  },
  {
    id: 11,
    title: 'Avatar 4',
    imageUrl: 'https://img/avatar-custom.jpg',
    linkUrl: null,
    movieId: 3,
    movie: {
      id: 3,
      title: 'Avatar 4',
      description: 'Trở lại Pandora.',
      posterUrl: 'https://img/avatar.jpg',
      status: 'COMING_SOON',
      genre: 'Phiêu lưu',
      durationMinutes: 180,
      ageRating: 'P',
    },
  },
];

describe('HomeHero', () => {
  it('hiển thị các banner phim do admin chọn và chuyển được giữa các phim', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HomeHero banners={banners} movie={fallbackMovie} isBestSeller />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Dune 3' })).toBeInTheDocument();
    expect(screen.getByText('Bom tấn tuần này')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Đặt vé phim này' })).toHaveAttribute('href', '/movies/2#lich-chieu');

    await user.click(screen.getByRole('button', { name: 'Banner sau' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Avatar 4' })).toBeInTheDocument();
    expect(screen.getByText('Sắp chiếu')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem chi tiết phim' })).toHaveAttribute('href', '/movies/3');
    expect(screen.getByAltText('Poster phim Avatar 4')).toHaveAttribute('src', 'https://img/avatar-custom.jpg');
  });

  it('tự dùng phim bán chạy nhất 7 ngày qua khi chưa có banner nào đang bật', () => {
    render(
      <MemoryRouter>
        <HomeHero banners={[]} movie={fallbackMovie} isBestSeller />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Phim Bán Chạy' })).toBeInTheDocument();
    expect(screen.getByText('Bán chạy nhất 7 ngày qua')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Banner sau' })).not.toBeInTheDocument();
  });
});
