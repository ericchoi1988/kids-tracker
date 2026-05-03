import Modal from './Modal.jsx';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({
  title = '請確認',
  message,
  confirmText = '確定',
  cancelText = '取消',
  variant = 'default',
  onConfirm,
  onCancel,
}) {
  const isDanger = variant === 'danger';
  return (
    <Modal title={title} onClose={onCancel} size="sm">
      <div className="space-y-5">
        <div className="flex gap-4 items-start">
          <div
            className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
              isDanger ? 'bg-coral/15 text-coral' : 'bg-sky/40 text-deepblue'
            }`}
          >
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="text-deepblue/80 leading-relaxed pt-2">{message}</p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onCancel} className="btn-secondary">
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`font-bold px-5 py-2.5 rounded-full shadow-pop active:scale-95 transition ${
              isDanger ? 'bg-coral text-white' : 'bg-deepblue text-white'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
