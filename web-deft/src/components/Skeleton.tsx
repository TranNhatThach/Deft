import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/75 ${className}`}
  />
);

export const KpiSkeletonStrip: React.FC = () => (
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Đang tải số liệu">
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="card-elevated rounded-2xl border border-hairline bg-surface p-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-3 h-6 w-28" />
        <Skeleton className="mt-2.5 h-3 w-16" />
      </div>
    ))}
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="card-elevated rounded-2xl border border-hairline bg-surface" aria-label="Đang tải dữ liệu">
    <div className="border-b border-hairline px-5 py-3.5">
      <Skeleton className="h-3.5 w-36" />
    </div>
    <div className="divide-y divide-hairline">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-2.5 w-20" />
            </div>
          </div>
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  </div>
);
