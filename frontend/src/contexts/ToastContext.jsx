import React, { createContext, useContext, useCallback, useReducer } from 'react';

// ─── State ────────────────────────────────────────────────────────────────────
const ToastContext = createContext(null);

const ADD_TOAST    = 'ADD';
const REMOVE_TOAST = 'REMOVE';

const toastReducer = (state, action) => {
  switch (action.type) {
    case ADD_TOAST:
      return [...state, action.payload];
    case REMOVE_TOAST:
      return state.filter(t => t.id !== action.id);
    default:
      return state;
  }
};

let _nextId = 0;

// ─── Provider ─────────────────────────────────────────────────────────────────
export const ToastProvider = ({ children }) => {
  const [toasts, dispatch] = useReducer(toastReducer, []);

  const dismiss = useCallback((id) => {
    dispatch({ type: REMOVE_TOAST, id });
  }, []);

  const show = useCallback((message, { type = 'info', duration = 4000, title } = {}) => {
    const id = ++_nextId;
    dispatch({ type: ADD_TOAST, payload: { id, message, type, title } });
    if (duration > 0) {
      setTimeout(() => dispatch({ type: REMOVE_TOAST, id }), duration);
    }
    return id;
  }, []);

  const toast = {
    show,
    success: (message, opts) => show(message, { type: 'success', ...opts }),
    error:   (message, opts) => show(message, { type: 'error',   ...opts }),
    warning: (message, opts) => show(message, { type: 'warning', ...opts }),
    info:    (message, opts) => show(message, { type: 'info',    ...opts }),
    dismiss,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
};

// ─── Toast icons (inline SVG so no extra dep) ─────────────────────────────────
const icons = {
  success: (
    <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 shrink-0" aria-hidden>
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 shrink-0" aria-hidden>
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 shrink-0" aria-hidden>
      <path d="M8 2L14.5 13.5H1.5L8 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 6.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="11" r="0.5" fill="currentColor" stroke="currentColor" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 shrink-0" aria-hidden>
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="5.5" r="0.5" fill="currentColor" stroke="currentColor" />
    </svg>
  ),
};

// ─── Per-type styles ──────────────────────────────────────────────────────────
const typeStyles = {
  success: {
    bar:  'bg-[#27a644]',
    icon: 'text-[#27a644]',
  },
  error: {
    bar:  'bg-red-500',
    icon: 'text-red-400',
  },
  warning: {
    bar:  'bg-amber-500',
    icon: 'text-amber-400',
  },
  info: {
    bar:  'bg-[#5e6ad2]',
    icon: 'text-[#828fff]',
  },
};

// ─── Single Toast ─────────────────────────────────────────────────────────────
const Toast = ({ toast, onDismiss }) => {
  const styles = typeStyles[toast.type] || typeStyles.info;

  return (
    <div
      role="alert"
      className="
        group relative flex items-start gap-3
        min-w-[280px] max-w-[380px] w-full
        bg-[#0f1011] border border-[#23252a]
        rounded-lg shadow-2xl
        px-4 py-3
        animate-in slide-in-from-bottom-2 fade-in
        duration-200
        overflow-hidden
      "
    >
      {/* Left accent bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-[3px] rounded-l-lg ${styles.bar}`} />

      {/* Icon */}
      <span className={`mt-0.5 ${styles.icon}`}>
        {icons[toast.type]}
      </span>

      {/* Text */}
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-[13px] font-semibold text-[#f7f8f8] leading-snug mb-0.5 font-[Inter,sans-serif]">
            {toast.title}
          </p>
        )}
        <p className="text-[12px] text-[#8a8f98] leading-snug font-[Inter,sans-serif] break-words">
          {toast.message}
        </p>
      </div>

      {/* Dismiss button */}
      <button
        onClick={() => onDismiss(toast.id)}
        className="
          shrink-0 text-[#62666d] hover:text-[#f7f8f8]
          transition-colors duration-150
          opacity-0 group-hover:opacity-100
          rounded p-0.5 -mr-1 -mt-0.5
        "
        aria-label="Dismiss"
      >
        <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3" aria-hidden>
          <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
};

// ─── Toast Container ──────────────────────────────────────────────────────────
const ToastContainer = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 items-end"
    >
      {toasts.map(t => (
        <Toast key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
};
