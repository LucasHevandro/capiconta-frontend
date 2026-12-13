import type { Metadata } from 'next';
import { ImportView } from './import-view';

export const metadata: Metadata = { title: 'Importar extrato | Capiconta' };

export default function ImportarPage() {
    return <ImportView />;
}