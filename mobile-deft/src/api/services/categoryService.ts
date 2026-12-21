import {
  API_PATHS,
  Category,
  CreateCategoryDto,
  UpdateCategoryDto,
} from '../../../../shared/types';
import { apiClient } from '../apiClient';

export async function listCategories(): Promise<Category[]> {
  const res = await apiClient.get<Category[]>(API_PATHS.CATEGORIES.BASE);
  return res.data;
}

export async function createCategory(dto: CreateCategoryDto): Promise<Category> {
  const res = await apiClient.post<Category>(API_PATHS.CATEGORIES.BASE, dto);
  return res.data;
}

export async function updateCategory(id: string, dto: UpdateCategoryDto): Promise<Category> {
  const res = await apiClient.patch<Category>(API_PATHS.CATEGORIES.BY_ID(id), dto);
  return res.data;
}

export async function deleteCategory(id: string): Promise<void> {
  await apiClient.delete(API_PATHS.CATEGORIES.BY_ID(id));
}
