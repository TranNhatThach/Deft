import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/components/BrandMark';
import { Icon } from '@/components/Icon';
import { LEGAL_DOCUMENTS, LEGAL_DOC_LIST, type LegalDocKey } from '@/content/legalDocs';
import { useTheme } from '@/contexts/ThemeContext';

interface LegalPageProps {
  docKey: LegalDocKey;
}

export const LegalPage: React.FC<LegalPageProps> = ({ docKey }) => {
  const { theme, toggleTheme } = useTheme();
  const doc = LEGAL_DOCUMENTS[docKey];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-hairline bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 text-ink hover:opacity-90">
            <BrandMark size={26} withAccessory={false} />
            <span className="hidden text-sm font-semibold tracking-tight sm:inline">DEFT</span>
          </Link>

          <nav aria-label="Tài liệu pháp lý" className="flex items-center gap-1">
            {LEGAL_DOC_LIST.map((item) => {
              const active = item.key === docKey;
              return (
                <Link
                  key={item.key}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                    active
                      ? 'bg-brand-soft text-brand-text'
                      : 'text-ink-secondary hover:bg-subtle hover:text-ink'
                  }`}
                >
                  {item.navLabel}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} forceLucide />
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="card-elevated space-y-6 rounded-2xl border border-hairline bg-surface p-6 sm:p-8">
          <header className="border-b border-hairline pb-5">
            <p className="text-xs font-medium text-brand-text tabular-nums">
              Phiên bản {doc.version}
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {doc.title}
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">{doc.subtitle}</p>
          </header>

          <div className="space-y-6 text-sm leading-relaxed text-ink-secondary">
            {doc.sections.map((section) => (
              <section key={section.title} className="space-y-2.5">
                <h2 className="text-base font-semibold text-ink">{section.title}</h2>
                {section.paragraphs?.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
                {section.bullets && (
                  <ul className="list-disc space-y-1.5 pl-5">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
                {section.table && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-ink-muted sm:hidden">
                      Vuốt ngang để xem đầy đủ bảng →
                    </p>
                    <div className="overflow-x-auto rounded-xl border border-hairline">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead className="bg-subtle/70 text-ink">
                        <tr>
                          {section.table.headers.map((h) => (
                            <th key={h} className="border-b border-hairline px-3 py-2.5 font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="align-top">
                            {row.cols.map((col, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-3 py-2.5 ${cIdx === 0 ? 'font-mono text-[11px] text-ink' : 'text-ink-secondary'}`}
                              >
                                {col}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  </div>
                )}
              </section>
            ))}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-5 text-xs text-ink-muted">
            <span>DEFT · Bản Beta (thông tin pháp nhân sẽ được cập nhật khi phát hành chính thức).</span>
            <Link
              to="/"
              className="inline-flex items-center gap-1 font-semibold text-brand-text hover:underline"
            >
              <span>Quay lại ứng dụng</span>
              <Icon name="arrow-right" size={13} forceLucide />
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
};
