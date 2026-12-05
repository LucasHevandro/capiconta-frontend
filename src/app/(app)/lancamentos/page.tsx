import { Suspense } from 'react';
import type { Metadata } from 'next';
import { TransactionsView } from './transactions-view';

export const metadata: Metadata = { title: 'Lançamentos | Capiconta' };

export default function LancamentosPage() {
    return (
        <Suspense>
            <TransactionsView />
        </Suspense>
    );
}