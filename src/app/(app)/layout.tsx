import type { ReactNode } from 'react';
import { Sidebar } from '@/components/layout/sidebar';
import { MobileNav } from '@/components/layout/mobile-nav';
import { InstallAppPrompt } from '@/components/pwa/install-app-prompt';

export default function AppLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-screen">
            <Sidebar />
            <div className="min-w-0 flex-1 pb-24 lg:pb-0">{children}</div>
            <MobileNav />
            {/* Só dentro do app: landing, login e páginas de texto ficam sem o convite */}
            <InstallAppPrompt />
        </div>
    );
}