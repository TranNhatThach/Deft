import {
  API_PATHS,
  CreateSavingsGoalDto,
  SavingsGoal,
  TopUpSavingsGoalDto,
  UpdateSavingsGoalDto,
  WithdrawSavingsGoalDto,
} from '../../../../shared/types';
import { apiClient } from '../apiClient';

export async function listSavingsGoals(): Promise<SavingsGoal[]> {
  const res = await apiClient.get<SavingsGoal[]>(API_PATHS.SAVINGS_GOALS.BASE);
  return res.data;
}

export async function createSavingsGoal(dto: CreateSavingsGoalDto): Promise<SavingsGoal> {
  const res = await apiClient.post<SavingsGoal>(API_PATHS.SAVINGS_GOALS.BASE, dto);
  return res.data;
}

export async function updateSavingsGoal(
  id: string,
  dto: UpdateSavingsGoalDto,
): Promise<SavingsGoal> {
  const res = await apiClient.patch<SavingsGoal>(API_PATHS.SAVINGS_GOALS.BY_ID(id), dto);
  return res.data;
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  await apiClient.delete(API_PATHS.SAVINGS_GOALS.BY_ID(id));
}

export async function topUpSavingsGoal(
  id: string,
  dto: TopUpSavingsGoalDto,
): Promise<SavingsGoal> {
  const res = await apiClient.post<SavingsGoal>(API_PATHS.SAVINGS_GOALS.TOP_UP(id), dto);
  return res.data;
}

export async function withdrawSavingsGoal(
  id: string,
  dto: WithdrawSavingsGoalDto,
): Promise<SavingsGoal> {
  const res = await apiClient.post<SavingsGoal>(API_PATHS.SAVINGS_GOALS.WITHDRAW(id), dto);
  return res.data;
}
