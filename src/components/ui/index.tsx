import { forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { X, Loader2 } from 'lucide-react';

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: 'bg-frog-600 text-white hover:bg-frog-700 shadow-soft',
  secondary: 'bg-white text-frog-800 border border-frog-200 hover:border-frog-400 hover:bg-frog-50 dark:bg-frog-900/40 dark:text-frog-100 dark:border-frog-700 dark:hover:bg-frog-800/60',
  soft: 'bg-frog-100 text-frog-700 hover:bg-frog-200 dark:bg-frog-800/60 dark:text-frog-100 dark:hover:bg-frog-700/60',
  ghost: 'text-frog-700 hover:bg-frog-100 dark:text-frog-200 dark:hover:bg-frog-800/50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
};
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2 rounded-xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 focus-ring disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] whitespace-nowrap',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex h-9 w-9 items-center justify-center rounded-lg text-frog-700 hover:bg-frog-100 dark:text-frog-200 dark:hover:bg-frog-800/60 transition focus-ring', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ className, children, as: As = 'div', ...rest }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' } & Record<string, unknown>) {
  return (
    <As className={cn('rounded-2xl bg-white dark:bg-[#231436] border border-frog-100 dark:border-frog-800/70 shadow-soft', className)} {...rest}>
      {children}
    </As>
  );
}

export function CardHeader({ title, icon, action, subtitle }: { title: ReactNode; icon?: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-frog-100 text-frog-600 dark:bg-frog-800 dark:text-frog-200">{icon}</span>}
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-frog-900 dark:text-white truncate">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 dark:text-frog-300">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Badge({ children, tone = 'purple', className }: { children: ReactNode; tone?: 'purple' | 'green' | 'red' | 'amber' | 'gray'; className?: string }) {
  const tones = {
    purple: 'bg-frog-100 text-frog-700 dark:bg-frog-800 dark:text-frog-100',
    green: 'bg-lily-100 text-lily-700 dark:bg-lily-700/30 dark:text-lily-200',
    red: 'bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200',
    gray: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-frog-900 dark:text-frog-100">{label}</label>
      {children}
      {error ? <p className="text-xs font-medium text-rose-600" role="alert">{error}</p> : hint ? <p className="text-xs text-slate-500 dark:text-frog-300">{hint}</p> : null}
    </div>
  );
}

const inputBase =
  'w-full rounded-xl border border-frog-200 bg-white px-3.5 py-2.5 text-sm text-frog-900 placeholder:text-slate-400 transition focus:border-frog-500 focus:outline-none focus:ring-4 focus:ring-frog-200/60 dark:bg-frog-900/40 dark:border-frog-700 dark:text-white dark:focus:ring-frog-700/50';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(inputBase, className)} {...rest} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(inputBase, 'resize-y leading-relaxed', className)} {...rest} />;
});
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputBase, 'pr-8', className)} {...rest}>
      {children}
    </select>
  );
}

export function ProgressBar({ value, className, tone = 'purple', label }: { value: number; className?: string; tone?: 'purple' | 'green'; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-frog-100 dark:bg-frog-800', className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cn('h-full rounded-full transition-all duration-500', tone === 'green' ? 'bg-lily-500' : 'bg-gradient-to-r from-frog-500 to-frog-600')} style={{ width: `${v}%` }} />
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-frog-200 dark:border-frog-800 px-6 py-10 text-center">
      {icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-frog-100 text-frog-600 dark:bg-frog-800 dark:text-frog-200">{icon}</div>}
      <p className="font-display font-bold text-frog-900 dark:text-white">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-frog-300">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, action, eyebrow }: { title: string; subtitle?: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-fade-up">
      <div>
        {eyebrow && <p className="text-xs font-bold uppercase tracking-wider text-frog-500 dark:text-frog-300">{eyebrow}</p>}
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-frog-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm sm:text-base text-slate-600 dark:text-frog-200">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={cn('inline-flex rounded-xl bg-frog-100 p-1 dark:bg-frog-900/60', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition focus-ring',
            value === o.value ? 'bg-white text-frog-800 shadow-soft dark:bg-frog-700 dark:text-white' : 'text-frog-600 hover:text-frog-800 dark:text-frog-300',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ selected, onClick, children, disabled }: { selected: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3.5 py-2 text-sm font-medium transition focus-ring disabled:opacity-40 disabled:cursor-not-allowed',
        selected
          ? 'border-frog-600 bg-frog-600 text-white shadow-soft'
          : 'border-frog-200 bg-white text-frog-800 hover:border-frog-400 dark:bg-frog-900/40 dark:border-frog-700 dark:text-frog-100',
      )}
    >
      {children}
    </button>
  );
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      const el = ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current?.querySelector<HTMLElement>('button');
      el?.focus();
    }, 20);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-frog-900/40 backdrop-blur-sm animate-[fadeUp_.2s_ease-out]" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className={cn('relative w-full max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1e1130] shadow-lift animate-fade-up', widths[size])}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-frog-100 dark:border-frog-800 bg-white/95 dark:bg-[#1e1130]/95 backdrop-blur px-5 py-4">
          <h2 id={id} className="font-display text-lg font-bold text-frog-900 dark:text-white">{title}</h2>
          <IconButton label="Close dialog" onClick={onClose}><X className="h-5 w-5" /></IconButton>
        </div>
        <div className="px-5 py-5" data-modal-body>{children}</div>
        {footer && <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-frog-100 dark:border-frog-800 bg-white/95 dark:bg-[#1e1130]/95 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel = 'Delete', onConfirm, onCancel, danger = true }: { open: boolean; title: string; body: ReactNode; confirmLabel?: string; onConfirm: () => void; onCancel: () => void; danger?: boolean }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="text-sm text-slate-600 dark:text-frog-200">{body}</div>
    </Modal>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-frog-100 dark:bg-frog-800/60', className)} />;
}

export function Checkbox({ checked, onChange, label, className }: { checked: boolean; onChange: () => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition focus-ring',
        checked ? 'border-lily-500 bg-lily-500 text-white' : 'border-frog-300 bg-white hover:border-frog-500 dark:bg-transparent dark:border-frog-500',
        className,
      )}
    >
      {checked && (
        <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
          <path d="M2 6.5l2.5 2.5L10 3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-semibold text-frog-900 dark:text-white">{label}</p>
        {description && <p className="text-xs text-slate-500 dark:text-frog-300 mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn('relative h-6 w-11 shrink-0 rounded-full transition focus-ring', checked ? 'bg-frog-600' : 'bg-slate-300 dark:bg-frog-800')}
      >
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </div>
  );
}
