import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn.ts';

// shadcn/ui Input, adapted to the project tokens.
export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  if (type === 'password') return <SecretInput className={className} {...props} />;
  return <PlainInput type={type} className={className} {...props} />;
}

function PlainInput({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-text placeholder:text-text-muted',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-critical',
        className,
      )}
      {...props}
    />
  );
}

/** A password or PIN with a button to show what was typed (T-205). */
function SecretInput({ className, ...props }: ComponentProps<'input'>) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  // Hidden again when the form is sent, so the browser doesn't remember it as ordinary text.
  useEffect(() => {
    const form = toggle.current?.form;
    const hide = () => setShown(false);
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <PlainInput
        {...props}
        type={shown ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn('pr-11', className)}
      />
      <button
        ref={toggle}
        type="button"
        aria-label={t(shown ? 'form.hideTyped' : 'form.showTyped')}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-text-muted hover:text-text"
        onClick={() => setShown((x) => !x)}
      >
        <Icon aria-hidden className="size-4" />
      </button>
    </div>
  );
}
