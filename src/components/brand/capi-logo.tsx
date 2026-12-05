import { cn } from '@/lib/utils';

export function CapiIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <circle cx="17" cy="18" r="5.5" fill="#7E5530" />
            <circle cx="47" cy="18" r="5.5" fill="#7E5530" />
            <rect x="10" y="16" width="44" height="42" rx="18" fill="#A8774A" />
            <rect x="17" y="36" width="30" height="20" rx="10" fill="#8A5E36" />
            <circle cx="22" cy="30" r="2.6" fill="#2A1A0E" />
            <circle cx="42" cy="30" r="2.6" fill="#2A1A0E" />
            <ellipse cx="27" cy="43" rx="2" ry="1.5" fill="#2A1A0E" />
            <ellipse cx="37" cy="43" rx="2" ry="1.5" fill="#2A1A0E" />
            <ellipse cx="32" cy="14" rx="10" ry="3.4" fill="#C9971A" />
            <ellipse cx="32" cy="12" rx="10" ry="3.4" fill="#F2C14E" />
        </svg>
    );
}

export function CapiLogo({ className }: { className?: string }) {
    return (
        <span className={cn('inline-flex items-center gap-2.5', className)}>
            <span className="grid size-11 place-items-center rounded-xl bg-forest-2">
                <CapiIcon className="size-8" />
            </span>
            <span className="font-display text-[28px] font-bold tracking-tight">
                capiconta
            </span>
        </span>
    );
}