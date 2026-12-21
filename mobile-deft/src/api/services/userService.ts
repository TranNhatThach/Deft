import {
  API_PATHS,
  ChangePasswordDto,
  UpdateUserDto,
  User,
  UserDataExportResponse,
} from '../../../../shared/types';
import { apiClient } from '../apiClient';

export async function getMe(): Promise<User> {
  const res = await apiClient.get<User>(API_PATHS.USERS.ME);
  return res.data;
}

export async function updateMe(dto: UpdateUserDto): Promise<User> {
  const res = await apiClient.patch<User>(API_PATHS.USERS.ME, dto);
  return res.data;
}

export async function exportMyData(): Promise<UserDataExportResponse> {
  const res = await apiClient.get<UserDataExportResponse>(API_PATHS.USERS.EXPORT);
  return res.data;
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete(API_PATHS.USERS.ME);
}

export async function changePassword(dto: ChangePasswordDto): Promise<void> {
  await apiClient.post(API_PATHS.AUTH.CHANGE_PASSWORD, dto);
}
