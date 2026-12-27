// Payload giống nhau giữa REST API và sự kiện new-notification.
export interface INotificationEvent {
  id: number;
  userId: number;
  subject: string;
  content: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  link?: string | null;
}
