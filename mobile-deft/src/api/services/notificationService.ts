import {
  API_PATHS,
  PaginatedNotificationsResponse,
  QueryNotificationsDto,
} from '../../../../shared/types';
import { apiClient } from '../apiClient';
import { mapNotification, NotificationListItem } from '../mappers';

export async function listNotifications(query: QueryNotificationsDto = {}): Promise<{
  items: NotificationListItem[];
  unreadCount: number;
  page: number;
  totalPages: number;
}> {
  const res = await apiClient.get<PaginatedNotificationsResponse>(API_PATHS.NOTIFICATIONS.BASE, {
    params: query,
  });
  const items = (res.data.data ?? []).map(mapNotification);
  return {
    items,
    unreadCount: res.data.unreadCount ?? 0,
    page: res.data.page ?? 1,
    totalPages: res.data.totalPages ?? 1,
  };
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiClient.patch(API_PATHS.NOTIFICATIONS.READ(id));
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.patch(API_PATHS.NOTIFICATIONS.READ_ALL);
}
