import { AlertTriangle } from 'lucide-react';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  deleting,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      className="fixed inset-0 z-50 bg-[#050914]/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-sm bg-[#111B32] border border-[#1E2E4E] p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-sm bg-red-950/70 border border-red-800/70 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-red-300" aria-hidden="true" />
          </div>
          <div>
            <h3 id="confirm-delete-title" className="font-display text-xl font-medium text-[#F4F1E9]">
              {title}
            </h3>
            <p className="mt-2 text-sm text-[#B7C0D1] leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="px-4 py-2 rounded-sm border border-[#223457] text-xs tracking-[0.12em] uppercase font-medium text-[#E6E2D8] hover:bg-[#192847] disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-sm bg-red-700 text-white text-xs tracking-[0.12em] uppercase font-semibold hover:bg-red-600 disabled:opacity-50 cursor-pointer"
          >
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}
