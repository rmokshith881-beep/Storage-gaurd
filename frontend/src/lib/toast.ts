export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'loading';

export interface ToastOptions {
  title?: string;
  description?: string;
  status?: ToastType;
  duration?: number;
  isClosable?: boolean;
}

// Overloads to support both string and options calls
export function toast(message: string, type?: ToastType): void;
export function toast(options: ToastOptions): void;

export function toast(arg1: string | ToastOptions, arg2?: ToastType): void {
  // Minimal, non-blocking toast stand-in. Replace with your UI toast lib.
  if (typeof window === 'undefined') return;

  if (typeof arg1 === 'string') {
    const type = (arg2 || 'info').toUpperCase();
    // eslint-disable-next-line no-console
    console.log(`[${type}]`, arg1);
    return;
  }

  const { title, description, status } = arg1;
  const prefix = status ? `[${status}] ` : '';
  const msg = [title, description].filter(Boolean).join(' - ');
  // eslint-disable-next-line no-console
  console.log(`${prefix}${msg || 'Notification'}`);
}

export default toast;
