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
        response?: { status?: number; data?: { message?: string | string[] } };
        code?: string;
    };

    if (err?.code === 'ERR_NETWORK') {
        return 'Não foi possível conectar ao servidor. Tente de novo em instantes.';
    }
    if (err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT') {
        return 'O servidor demorou para responder. Confira sua conexão e tente de novo.';
    }

    const status = err?.response?.status;
    // A API manda "ThrottlerException: Too Many Requests", em inglês
    if (status === 429) {
        return 'Muitas tentativas em pouco tempo. Espere um minuto e tente de novo.';
    }
    // 5xx: a mensagem da API ("Internal server error") não ajuda quem está usando
    if (status !== undefined && status >= 500) {
        return 'O servidor teve um problema. Tente de novo em instantes.';
    }

    const message = err?.response?.data?.message;
    if (Array.isArray(message)) return message[0] ?? fallback;
    if (typeof message === 'string' && message.trim()) return message;
    return fallback;
}