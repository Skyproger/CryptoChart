'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

export function MarketRequestError({ message }: { message: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="mx-auto flex max-w-360 flex-wrap items-center gap-3 px-5 py-8 text-amber-300">
      <p role="status">{message}</p>
      <button
        type="button"
        className="underline disabled:opacity-50"
        disabled={isPending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {isPending ? 'Загрузка…' : 'Повторить'}
      </button>
    </div>
  );
}
