import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_DOCUMENTS, type LegalDocKey } from '@/content/legalDocs';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { Icon } from './Icon';

interface LegalModalProps {
  doc: LegalDocKey | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ doc, onClose }) => {
  const panelRef = useFocusTrap<HTMLDivElement>(Boolean(doc));

  useEffect(() => {
    if (!doc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [doc, onClose]);

  if (!doc) return null;

  const activeDoc = LEGAL_DOCUMENTS[doc];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-hairline bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
          <div>
            <h2 id="legal-modal-title" className="text-sm font-semibold text-ink">
              {activeDoc.title}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              Phiên bản: {activeDoc.version}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tài liệu pháp lý"
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-ink-secondary">
          {activeDoc.sections.map((section) => (
            <section key={section.title} className="space-y-1.5">
              <h3 className="text-xs font-semibold text-ink">{section.title}</h3>
              {section.paragraphs?.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-1 pl-4">
                  {section.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              )}
              {section.table && (
                <div className="overflow-x-auto rounded-lg border border-hairline">
                  <table className="w-full min-w-[460px] border-collapse text-left text-[11px]">
                    <thead className="bg-subtle/70 text-ink">
                      <tr>
                        {section.table.headers.map((h) => (
                          <th key={h} className="border-b border-hairline px-2.5 py-1.5 font-semibold">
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
                              className={`px-2.5 py-1.5 ${cIdx === 0 ? 'font-mono text-ink' : 'text-ink-secondary'}`}
                            >
                              {col}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-hairline px-5 py-3">
          <Link
            to={activeDoc.path}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-text hover:underline"
          >
            <span>Mở trang riêng</span>
            <Icon name="arrow-up-right" size={13} forceLucide />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
