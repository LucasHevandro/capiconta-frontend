/**
 * Lançamento rápido: transforma uma frase ("mercado 120 no nubank ontem", "recebi 5.000 de salário",
 * "transferi 500 do itaú para a poupança") num rascunho do formulário. Função pura, sem rede:
 * roda enquanto a pessoa digita ou depois do ditado por voz. O que não reconhece fica em branco
 * para a pessoa completar.
 */

export type QuickType = 'INCOME' | 'EXPENSE' | 'TRANSFER';

export interface QuickAccount {
    id: string;
    name: string;
    isCard: boolean;
}

export interface QuickCategory {
    id: string;
    name: string;
    kind: 'INCOME' | 'EXPENSE';
}

/** Lançamentos que a pessoa repete (sugestões do servidor, do mais usado ao menos usado). */
export interface QuickHistory {
    type: QuickType;
    description: string;
    categoryId: string | null;
    accountId: string;
    destinationAccountId: string | null;
}

export interface QuickContext {
    accounts: QuickAccount[];
    categories: QuickCategory[];
    history: QuickHistory[];
    /** AAAA-MM-DD */
    today: string;
}

export interface QuickDraft {
    type?: QuickType;
    amount?: number;
    description?: string;
    date?: string;
    accountId?: string;
    destinationAccountId?: string;
    categoryId?: string;
    installments?: number;
}

/** Sem acento e em minúsculas, mantendo o comprimento (os índices valem para o texto original). */
export function fold(text: string): string {
    return text.split('').map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() || ' ').join('');
}

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fromIso = (s: string) => new Date(`${s}T00:00:00Z`);
const addDays = (s: string, n: number) => {
    const d = fromIso(s);
    d.setUTCDate(d.getUTCDate() + n);
    return iso(d);
};

const MONTHS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WEEKDAYS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];

/** Dia que existe no mês: 31 de fevereiro vira 28 (ou 29). */
function dateOf(year: number, month: number, day: number) {
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return `${year}-${pad(month)}-${pad(Math.min(day, last))}`;
}

interface Hit {
    start: number;
    end: number;
}

/**
 * Trechos reconhecidos são apagados do texto (trocados por espaços, para os índices continuarem
 * valendo); o que sobrar no fim vira a descrição.
 */
class Scanner {
    folded: string;
    constructor(public original: string) {
        this.folded = fold(original);
    }
    take(regex: RegExp): RegExpExecArray | null {
        const match = regex.exec(this.folded);
        if (match) this.erase({ start: match.index, end: match.index + match[0].length });
        return match;
    }
    erase({ start, end }: Hit) {
        const blank = ' '.repeat(end - start);
        this.folded = this.folded.slice(0, start) + blank + this.folded.slice(end);
        this.original = this.original.slice(0, start) + blank + this.original.slice(end);
    }
}

/** "1.234,56" / "1234.5" / "12,90" / "120" → número. */
function parseNumber(text: string): number | null {
    let s = text.replace(/\s/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const value = Number(s);
    return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

function takeInstallments(s: Scanner): number | undefined {
    const m = s.take(/\b(?:(?:parcelad[oa]\s+)?em\s+)?(\d{1,2})\s*(?:x|vezes|parcelas)\b/);
    if (!m) return undefined;
    const n = Number(m[1]);
    return n >= 2 && n <= 24 ? n : undefined;
}

function takeDate(s: Scanner, today: string): string | undefined {
    const [ty, tm, td] = today.split('-').map(Number);

    if (s.take(/\banteontem\b/)) return addDays(today, -2);
    if (s.take(/\bontem\b/)) return addDays(today, -1);
    if (s.take(/\bamanha\b/)) return addDays(today, 1);
    if (s.take(/\bhoje\b/)) return today;

    // 05/12, 5/12/2026
    let m = s.take(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (m) {
        const month = Number(m[2]);
        if (month >= 1 && month <= 12) {
            const year = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : ty;
            return dateOf(year, month, Number(m[1]));
        }
    }

    // dia 5, dia 5 de novembro
    m = s.take(new RegExp(`\\b(?:n?o\\s+)?dia\\s+(\\d{1,2})(?:\\s+de\\s+(${MONTHS.join('|')}))?\\b`));
    if (m) {
        const day = Number(m[1]);
        if (m[2]) {
            const month = MONTHS.indexOf(m[2]) + 1;
            return dateOf(month > tm ? ty - 1 : ty, month, day);
        }
        // Sem mês: o dia que já passou (dia 20 falado no dia 12 é o do mês passado)
        return day > td ? dateOf(tm === 1 ? ty - 1 : ty, tm === 1 ? 12 : tm - 1, day) : dateOf(ty, tm, day);
    }

    // segunda, na sexta passada: a última vez que foi esse dia (hoje conta)
    m = s.take(new RegExp(`\\b(?:n[ao]\\s+)?(${WEEKDAYS.join('|')})(?:-feira)?(?:\\s+passad[ao])?\\b`));
    if (m) {
        const target = WEEKDAYS.indexOf(m[1]);
        const back = (fromIso(today).getUTCDay() - target + 7) % 7;
        return addDays(today, -back);
    }
    return undefined;
}

function takeAmount(s: Scanner): number | undefined {
    // "120 reais e 50 centavos"
    let m = s.take(/(?:r\$\s*)?(\d[\d.]*)\s*(?:reais|real)\s+e\s+(\d{1,2})\s*centavos?/);
    if (m) {
        const reais = parseNumber(m[1]);
        return reais === null ? undefined : Math.round((reais + Number(m[2]) / 100) * 100) / 100;
    }
    m = s.take(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?:\s*(?:reais|real|conto|contos|pila))?/);
    return m ? (parseNumber(m[1]) ?? undefined) : undefined;
}

/** Palavras do nome que identificam a conta (ignora "conta", "cartão", "banco"...). */
const GENERIC = new Set(['conta', 'cartao', 'banco', 'de', 'do', 'da', 'credito', 'debito', 'corrente', 'digital', 'o', 'a']);
const nameWords = (name: string) => fold(name).split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !GENERIC.has(w));

interface AccountHit extends Hit {
    account: QuickAccount;
    /** "de/do X" (origem) ou "para/pro X" (destino) logo antes */
    role: 'from' | 'to' | null;
}

function findAccounts(s: Scanner, accounts: QuickAccount[], wantsCard: boolean): AccountHit[] {
    // Nome completo primeiro; depois a palavra que distingue (o "nubank" de "Nubank Conta")
    const candidates: { account: QuickAccount; phrase: string }[] = [];
    for (const account of accounts) {
        candidates.push({ account, phrase: fold(account.name).trim() });
        for (const word of nameWords(account.name)) candidates.push({ account, phrase: word });
    }
    candidates.sort((a, b) => b.phrase.length - a.phrase.length);

    const hits: AccountHit[] = [];
    for (const { phrase } of candidates) {
        if (!phrase) continue;
        const regex = new RegExp(
            `(?:\\b(de|do|da|para|pra|pro|no|na|pelo|pela|com\\s+o|com\\s+a|com)\\s+)?(?:\\b(?:a|o)\\s+)?(?:\\b(?:conta|cartao)\\s+(?:de\\s+credito\\s+)?(?:do|da|de)?\\s*)?\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`,
        );
        const m = regex.exec(s.folded);
        if (!m) continue;
        // Mesma palavra em mais de uma conta (Nubank conta e cartão): decide pelo "cartão"/"crédito"
        const owners = candidates.filter((c) => c.phrase === phrase).map((c) => c.account);
        const unique = [...new Map(owners.map((a) => [a.id, a])).values()];
        const account = unique.find((a) => a.isCard === wantsCard) ?? unique[0];
        if (hits.some((h) => h.account.id === account.id)) continue;
        const prep = m[1]?.replace(/\s+.*/, '');
        hits.push({
            start: m.index,
            end: m.index + m[0].length,
            account,
            role: prep === 'de' || prep === 'do' || prep === 'da' ? 'from' : prep === 'para' || prep === 'pra' || prep === 'pro' ? 'to' : null,
        });
        s.erase({ start: m.index, end: m.index + m[0].length });
    }
    return hits.sort((a, b) => a.start - b.start);
}

const INCOME_WORDS = /\b(recebi|recebido|receber|ganhei|entrou|entrada|salario|rendimento|reembolso|pagamento recebido)\b/;
const TRANSFER_WORDS = /\b(transferi|transferencia|transferir|transfere|passei|movi|guardei)\b/;
const CARD_WORDS = /\b(cartao|credito)\b/;

/** Palavras que não são a descrição: verbos de lançar, preposições e conectivos. */
const FILLER = new Set([
    'gastei', 'paguei', 'comprei', 'gasto', 'compra', 'pagamento', 'pago', 'foi', 'deu', 'recebi', 'recebido', 'ganhei',
    'entrou', 'transferi', 'transferir', 'transfere', 'passei', 'movi', 'guardei', 'de', 'do', 'da', 'dos', 'das', 'no',
    'na', 'nos', 'nas', 'em', 'com', 'o', 'a', 'os', 'as', 'um', 'uma', 'pra', 'pro', 'para', 'pelo', 'pela', 'e',
    'reais', 'real', 'r$', 'valor', 'cartao', 'credito', 'debito', 'conta', 'via', 'pix', 'entrada', 'saida',
]);

/** Ex.: "mercado" → categoria "Mercado"; só usa se a pessoa tiver uma categoria com esse nome. */
export const KEYWORDS: [RegExp, string[]][] = [
    [/\b(mercado|supermercado|feira|hortifruti|acougue|padaria)\b/, ['mercado', 'supermercado', 'alimentacao']],
    [/\b(ifood|restaurante|lanche|lanchonete|pizza|hamburguer|almoco|jantar|cafe)\b/, ['restaurante', 'restaurantes', 'alimentacao', 'lazer']],
    [/\b(uber|taxi|onibus|metro|gasolina|combustivel|estacionamento|pedagio|posto)\b/, ['transporte', 'carro', 'combustivel']],
    [/\b(farmacia|remedio|medico|consulta|exame|dentista)\b/, ['saude', 'farmacia']],
    [/\b(aluguel|condominio|luz|energia|agua|internet|gas)\b/, ['moradia', 'casa', 'contas']],
    [/\b(netflix|spotify|youtube|disney|prime|assinatura|streaming)\b/, ['assinaturas', 'assinatura', 'lazer']],
    [/\b(cinema|show|bar|viagem|passeio)\b/, ['lazer']],
    [/\b(escola|faculdade|curso|livro|mensalidade)\b/, ['educacao']],
    [/\b(roupa|roupas|tenis|sapato|loja)\b/, ['roupas', 'compras', 'vestuario']],
    [/\b(salario|holerite)\b/, ['salario']],
    [/\b(freela|freelance|bico|servico)\b/, ['freelance', 'extra', 'renda extra']],
];

const capitalize = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : text);
const singular = (w: string) => w.replace(/s$/, '');

export function parseQuickEntry(text: string, ctx: QuickContext): QuickDraft {
    const draft: QuickDraft = {};
    if (!text.trim()) return draft;
    const s = new Scanner(` ${text.trim()} `);

    const wantsCard = CARD_WORDS.test(s.folded);
    const income = INCOME_WORDS.test(s.folded);
    const transferWord = TRANSFER_WORDS.test(s.folded);
    const invoice = /\bfatura\b/.test(s.folded);

    const installments = takeInstallments(s);
    const date = takeDate(s, ctx.today);
    if (date) draft.date = date;
    const accountHits = findAccounts(s, ctx.accounts, wantsCard);
    const amount = takeAmount(s);
    if (amount !== undefined) draft.amount = amount;

    // Tipo: transferência (palavra, "de X para Y", pagar fatura do cartão), entrada, ou saída
    const cardHit = accountHits.find((h) => h.account.isCard);
    if (transferWord || (accountHits.length >= 2 && accountHits.some((h) => h.role)) || (invoice && cardHit)) {
        draft.type = 'TRANSFER';
        const to = accountHits.find((h) => h.role === 'to') ?? (invoice ? cardHit : undefined) ?? accountHits[1];
        const from = accountHits.find((h) => h !== to && h.role !== 'to') ?? (accountHits[0] !== to ? accountHits[0] : undefined);
        if (from && !from.account.isCard) draft.accountId = from.account.id;
        if (to) draft.destinationAccountId = to.account.id;
    } else {
        draft.type = income ? 'INCOME' : 'EXPENSE';
        if (accountHits[0]) draft.accountId = accountHits[0].account.id;
        // "no cartão" sem dizer qual: se só existe um cartão, é ele
        const cards = ctx.accounts.filter((a) => a.isCard);
        if (!draft.accountId && wantsCard && cards.length === 1) draft.accountId = cards[0].id;
        if (installments && draft.type === 'EXPENSE') draft.installments = installments;
    }

    // Descrição: o que sobrou, sem verbos e preposições nas pontas
    const words = s.original.split(/\s+/).filter(Boolean);
    while (words.length && FILLER.has(fold(words[0]))) words.shift();
    while (words.length && FILLER.has(fold(words[words.length - 1]))) words.pop();
    const description = words.filter((w, i) => i === 0 || i === words.length - 1 || !['reais', 'real'].includes(fold(w))).join(' ');
    if (description) draft.description = capitalize(description);

    const kind = draft.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
    const descKey = fold(draft.description ?? '').trim();

    // 1) Já lançou isso antes: mesma categoria e conta (e o tipo, se a frase não disse)
    if (descKey && draft.type !== 'TRANSFER') {
        const same = ctx.history.find(
            (h) => h.type === draft.type && fold(h.description).trim() === descKey,
        ) ?? ctx.history.find((h) => {
            const name = fold(h.description).trim();
            return h.type === draft.type && descKey.length >= 3 && (name.startsWith(descKey) || descKey.startsWith(name));
        });
        if (same) {
            if (same.categoryId && ctx.categories.some((c) => c.id === same.categoryId && c.kind === kind)) {
                draft.categoryId = same.categoryId;
            }
            if (!draft.accountId && ctx.accounts.some((a) => a.id === same.accountId)) draft.accountId = same.accountId;
            if (!draft.description || fold(draft.description).trim() === fold(same.description).trim()) {
                draft.description = same.description;
            }
        }
    }

    // 2) O nome de uma categoria aparece na frase (uma categoria de entrada, sem palavra de
    //    entrada, também decide o tipo: "bico 300 renda extra")
    if (!draft.categoryId && draft.type !== 'TRANSFER') {
        const textWords = new Set(fold(text).split(/[^a-z0-9]+/).filter(Boolean).map(singular));
        const named = (k: 'INCOME' | 'EXPENSE') =>
            ctx.categories
                .filter((c) => c.kind === k)
                .find((c) => {
                    const cw = fold(c.name).split(/[^a-z0-9]+/).filter((w) => w.length >= 3).map(singular);
                    return cw.length > 0 && cw.every((w) => textWords.has(w));
                });
        const byName = named(kind);
        const incomeByName = !byName && draft.type === 'EXPENSE' ? named('INCOME') : undefined;
        if (byName) draft.categoryId = byName.id;
        else if (incomeByName) {
            draft.type = 'INCOME';
            draft.categoryId = incomeByName.id;
            delete draft.installments;
        }
        // O nome da categoria sai da descrição, se sobrar outra coisa ("Ifood com alimentação" → "Ifood")
        const chosen = byName ?? incomeByName;
        if (chosen && draft.description) {
            const drop = new Set(fold(chosen.name).split(/[^a-z0-9]+/).filter(Boolean).map(singular));
            const rest = draft.description.split(/\s+/).filter((w) => !drop.has(singular(fold(w))));
            while (rest.length && FILLER.has(fold(rest[rest.length - 1]))) rest.pop();
            if (rest.length) draft.description = capitalize(rest.join(' '));
        }
    }

    // 3) Palavras conhecidas → categoria com nome parecido
    if (!draft.categoryId && draft.type !== 'TRANSFER') {
        const kindNow = draft.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
        const folded = fold(text);
        for (const [regex, names] of KEYWORDS) {
            if (!regex.test(folded)) continue;
            const found = names
                .map((n) => ctx.categories.find((c) => c.kind === kindNow && fold(c.name).trim() === n))
                .find(Boolean);
            if (found) {
                draft.categoryId = found.id;
                break;
            }
        }
    }

    if (!draft.description && draft.type === 'TRANSFER') draft.description = invoice ? 'Pagamento da fatura' : 'Transferência';
    if (!draft.description && draft.categoryId) {
        draft.description = ctx.categories.find((c) => c.id === draft.categoryId)?.name;
    }
    return draft;
}