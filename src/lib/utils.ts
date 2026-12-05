import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/** Mensagem de erro vinda do NestJS ({ message: string | string[] }). */
export function getErrorMessage(
    error: unknown,
    fallback = 'Ocorreu um erro inesperado',
): string {
    const err = error as {
        response?: { data?: { message?: string | string[] } };
        code?: string;
    };

    if (err?.code === 'ERR_NETWORK') {
        return 'Não foi possível conectar ao servidor. Tente de novo em instantes.';
    }

    const message = err?.response?.data?.message;
    if (Array.isArray(message)) return message[0] ?? fallback;
    if (typeof message === 'string' && message.trim()) return message;
    return fallback;
}