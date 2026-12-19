export type ApiKeyScope = 'read' | 'write';

/** Chave como aparece na lista: a chave inteira nunca volta do servidor depois de criada */
export interface ApiKey {
    id: string;
    name: string;
    /** Começo da chave (cpk_xxxxxxxx), para reconhecer */
    prefix: string;
    scopes: ApiKeyScope[];
    lastUsedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
}

/** Resposta da criação: a única vez que a chave inteira aparece */
export interface CreatedApiKey extends ApiKey {
    key: string;
}

export interface ApiKeyInput {
    name: string;
    scopes: ApiKeyScope[];
}