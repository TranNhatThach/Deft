# The 6 Formal Block Properties (DEFT Engineering Reference)

Inspired by `DeadInternetStudios/100x-engineer-skill`. Instead of trying to prove an entire app correct at once, break each change into small blocks and verify all 6 properties per block.

## Property Template

For a block `B` (e.g., `TransactionsService.create`, `BudgetPeriodsService.create`, `apiClient 401 refresh interceptor`, `DashboardSummaryCard`):

1. **State**
   - What persisted rows, tokens, or React states can exist?
   - Example: `budget_periods.status ∈ {'open', 'closed'}`; `amount > 0` with `DECIMAL(14,2)`.
2. **Transitions**
   - Which state changes are legal vs forbidden?
   - Example: Creating a new `budget_period` transitions any prior `open` period for that `user_id` to `closed` inside one atomic DB transaction.
3. **Preconditions**
   - What must hold before executing?
   - Example: Authenticated `user_id` from verified JWT `sub`; `category_id` belongs to `user_id`; `transaction_date` falls inside an `open` period `[start_date, end_date]`.
4. **Postconditions**
   - What is guaranteed upon completion?
   - Example: `transaction` persisted; if `type === 'expense'`, matching `budgets.spent_amount` incremented atomically; `alert_logs` + `notifications` created once for newly crossed thresholds `(50, 70, 80, 100)`.
5. **Invariants**
   - What must remain true before, during, and after every execution (including concurrent calls)?
   - Example: At most 1 `open` period per user; `(budget_period_id, category_id, threshold)` never produces duplicate alert notifications under concurrent requests; UI never shows stale cross-user state after logout/401.
6. **Liveness**
   - Does every flow eventually reach a clean terminal state (success or explicit structured error)?
   - Example: If `/auth/refresh` fails with 401/403, `failedQueue` rejects cleanly, `isRefreshing` resets to `false`, stored session clears immediately, and UI routes to Login (no infinite retry loop).

## Planted-Bug Rule
A test suite only counts as proof if it fails when the invariant is broken. When writing a new regression or invariant test, verify conceptually (or by temporary mutation check) that removing the guard causes the test to fail red before keeping the green pass.
