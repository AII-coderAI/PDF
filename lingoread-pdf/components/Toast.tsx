import React, { useEffect } from 'react';
import { X, AlertCircle, CheckCircle, Info } from 'lucide-react';

export interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type = 'info', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-red-500 text-white',
    info: 'bg-gray-800 text-white'
  };

  const Icon = type === 'success' ? CheckCircle : type === 'error' ? AlertCircle : Info;

  return (
    <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[120] flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl ${styles[type]} animate-in slide-in-from-top-2 fade-in duration-300`}>
      <Icon size={20} className="shrink-0" />
      <span className="font-medium text-sm">{message}</span>
      <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors ml-2">
        <X size={16} />
      </button>
    </div>
  );
};

export default Toast;