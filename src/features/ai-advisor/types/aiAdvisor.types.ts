// Một suất chiếu server đã đối chiếu với cơ sở dữ liệu
export interface ISuggestedShowtime {
  showtimeId: number;
  startTime: string;
  cinemaName: string;
  format: string;
  price?: number | null;
  seatsLeft?: number;
}

// Một thẻ phim gợi ý
export interface ISuggestedMovie {
  movieId: number;
  title: string;
  posterUrl: string | null;
  reason: string;
  showtimes: ISuggestedShowtime[];
}

// Phản hồi của POST /ai-advisor/chat
export interface IAdvisorReply {
  reply: string;
  suggestions: ISuggestedMovie[];
}

// Một lượt hội thoại gửi kèm để trợ lý nhớ ngữ cảnh
export interface IChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

// Cuộc trò chuyện máy chủ đang giữ cho tài khoản, tự xóa sau 24 giờ.
export interface ISavedChat {
  messages: IChatMessage[];
  expiresAt: string | null;
}

// Một tin nhắn hiển thị trên màn hình
export interface IChatMessage extends IChatTurn {
  id: number;
  suggestions: ISuggestedMovie[];
}
