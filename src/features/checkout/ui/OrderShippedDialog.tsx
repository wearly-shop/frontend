'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

type OrderShippedDialogProps = {
  open: boolean;
  title: string;
  sent: string;
  thanks: string;
  homeLabel: string;
};

export default function OrderShippedDialog({
  open,
  title,
  sent,
  thanks,
  homeLabel,
}: OrderShippedDialogProps) {
  const homeRef = useRef<HTMLAnchorElement>(null);
  const titleId = 'order-shipped-title';

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    homeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-4">
      <div className="animate-order-backdrop absolute inset-0 bg-black/45" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-order-modal relative flex h-auto min-h-[335px] w-[min(575px,calc(100vw-32px))] flex-col items-center justify-center bg-[#fafafa] px-6 py-8 text-center sm:h-[335px] sm:px-10"
      >
        <Image
          src="/images/bird-ok.png"
          alt=""
          width={110}
          height={83}
          className="h-[83px] w-[110px] object-contain"
        />
        <h2
          id={titleId}
          className="m-0 mt-3 font-heading text-[26px] leading-[1.2] font-semibold tracking-[0.05em] text-black sm:text-[30px]"
        >
          {title}
        </h2>
        <p className="m-0 mt-2 max-w-[460px] font-heading text-[18px] leading-[2] font-normal tracking-[0.05em] text-black sm:text-[20px]">
          {sent}
        </p>
        <p className="m-0 font-heading text-[18px] leading-[2] font-medium tracking-[0.05em] text-black sm:text-[20px]">
          {thanks}
        </p>
        <Link
          ref={homeRef}
          href="/"
          className="mt-4 inline-flex h-[51px] w-[117px] items-center justify-center rounded-[5px] bg-[#131118] font-[family-name:var(--font-poppins)] text-[16px] font-medium text-[#fafafa] no-underline"
        >
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
