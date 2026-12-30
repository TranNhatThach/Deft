import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type {
  Budget,
  BudgetPeriod,
  Category,
  SavingsGoal,
  Transaction,
} from '@shared/types';
import {
  budgetPeriodsApi,
  categoriesApi,
  notificationsApi,
} from '@/api/services';
import { useAuth } from './AuthContext';

export type DrawerState =
  | { type: 'closed' }
  | { type: 'transaction'; transaction?: Transaction | null; defaultType?: 'expense' | 'income' }
  | { type: 'budget'; budgetPeriodId: string; budget?: Budget | null; existingCategoryIds?: string[] }
  | { type: 'goal'; goal?: SavingsGoal | null };

interface WorkspaceContextValue {
  periods: BudgetPeriod[];
  currentPeriod: BudgetPeriod | null;
  selectedPeriodId: string | null;
  setSelectedPeriodId: (id: string | null) => void;
  selectedPeriod: BudgetPeriod | null;
  categories: Category[];
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  loadingWorkspace: boolean;
  workspaceRevision: number;
  bumpRevision: () => void;
  refreshWorkspace: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  drawer: DrawerState;
  openDrawer: (state: DrawerState) => void;
  closeDrawer: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  legalDoc: 'privacy' | 'terms' | 'cookies' | null;
  openLegalDoc: (doc: 'privacy' | 'terms' | 'cookies') => void;
  closeLegalDoc: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [periods, setPeriods] = useState<BudgetPeriod[]>([]);
  const [currentPeriod, setCurrentPeriod] = useState<BudgetPeriod | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(false);
  const [workspaceRevision, setWorkspaceRevision] = useState<number>(0);
  const [drawer, setDrawer] = useState<DrawerState>({ type: 'closed' });
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | 'cookies' | null>(null);

  const bumpRevision = useCallback(() => {
    setWorkspaceRevision((prev) => prev + 1);
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationsApi.list({ is_read: false, page: 1, limit: 1 });
      setUnreadCount(typeof res.unreadCount === 'number' ? res.unreadCount : 0);
    } catch {
      // Keep prior badge count silently on transient network error
    }
  }, [user]);

  const refreshWorkspace = useCallback(async () => {
    if (!user) return;
    setLoadingWorkspace(true);
    try {
      const [periodList, current, categoryList, notifRes] = await Promise.all([
        budgetPeriodsApi.list().catch(() => [] as BudgetPeriod[]),
        budgetPeriodsApi.getCurrent().catch(() => null),
        categoriesApi.list().catch(() => [] as Category[]),
        notificationsApi.list({ is_read: false, page: 1, limit: 1 }).catch(() => null),
      ]);

      setPeriods(periodList);
      setCurrentPeriod(current);
      setCategories(categoryList);
      if (notifRes && typeof notifRes.unreadCount === 'number') {
        setUnreadCount(notifRes.unreadCount);
      }

      setSelectedPeriodId((prev) => {
        if (prev && periodList.some((p) => p.id === prev)) return prev;
        if (current) return current.id;
        return periodList[0]?.id ?? null;
      });
    } finally {
      setLoadingWorkspace(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      // Strictly purge all in-memory user state on logout/switch
      setPeriods([]);
      setCurrentPeriod(null);
      setSelectedPeriodId(null);
      setCategories([]);
      setUnreadCount(0);
      setDrawer({ type: 'closed' });
      setPaletteOpen(false);
      return;
    }
    void refreshWorkspace();
  }, [user, refreshWorkspace]);

  // Global Cmd/Ctrl+K shortcut for Command Palette
  useEffect(() => {
    if (!user) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user]);

  const selectedPeriod =
    periods.find((p) => p.id === selectedPeriodId) ?? currentPeriod ?? null;

  const openDrawer = useCallback((state: DrawerState) => setDrawer(state), []);
  const closeDrawer = useCallback(() => setDrawer({ type: 'closed' }), []);
  const openLegalDoc = useCallback((doc: 'privacy' | 'terms' | 'cookies') => setLegalDoc(doc), []);
  const closeLegalDoc = useCallback(() => setLegalDoc(null), []);

  return (
    <WorkspaceContext.Provider
      value={{
        periods,
        currentPeriod,
        selectedPeriodId,
        setSelectedPeriodId,
        selectedPeriod,
        categories,
        unreadCount,
        setUnreadCount,
        loadingWorkspace,
        workspaceRevision,
        bumpRevision,
        refreshWorkspace,
        refreshUnreadCount,
        drawer,
        openDrawer,
        closeDrawer,
        paletteOpen,
        setPaletteOpen,
        legalDoc,
        openLegalDoc,
        closeLegalDoc,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
