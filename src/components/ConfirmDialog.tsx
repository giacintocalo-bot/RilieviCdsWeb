import React, { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Annulla',
  tone = 'primary',
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border-2 border-[#0B1320] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          {tone === 'danger' && (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDEAEA] text-[#A61B1B]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <h2 id="confirm-dialog-title" className="text-xl font-bold text-[#0B1320]">
              {title}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#334155]">{description}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[52px] rounded-xl border-2 border-[#94A3B8] bg-white px-4 text-base font-bold text-[#0B1320] transition-colors hover:bg-[#F4F6F9] active:scale-[0.99] whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[52px] rounded-xl px-4 text-base font-bold text-white transition-colors active:scale-[0.99] whitespace-nowrap ${
              tone === 'danger'
                ? 'bg-[#A61B1B] hover:bg-[#821313]'
                : 'bg-[#0A3D82] hover:bg-[#072D61]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
