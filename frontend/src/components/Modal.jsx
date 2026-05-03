import { X } from 'lucide-react';
import { useEffect } from 'react';

export default function Modal({ title, onClose, children, size = 'md' }) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const widthClass = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
  }[size] || 'max-w-xl';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-deepblue/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`bg-cream rounded-chunky shadow-xl w-full ${widthClass} max-h-[90vh] flex flex-col border-4 border-white`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-deepblue/10">
          <h2 className="text-xl">{title}</h2>
          <button
            onClick={onClose}
            className="text-deepblue/50 hover:text-deepblue p-1 rounded-full hover:bg-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="overflow-y-auto scroll-soft p-6">{children}</div>
      </div>
    </div>
  );
}
