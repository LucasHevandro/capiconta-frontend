import { readFileSync, writeFileSync } from 'node:fs';
const patches = [
    {
        "file": "src/app/(app)/lancamentos/transaction-form-dialog.tsx",
        "reps": [
            [
                "    useDeleteTransaction,\n",
                "    useDeleteTransaction,\n    useTransactionSuggestions,\n"
            ],
            [
                "import { AccountOptions } from '@/components/account-options';\n",
                "import { AccountOptions } from '@/components/account-options';\nimport type { QuickDraft } from '@/lib/quick-entry';\nimport { QuickEntry } from './quick-entry';\n"
            ],
            [
                "    const categories = useCategories(kind);\n",
                "    const categories = useCategories(kind);\n    // Lançamento rápido (só ao criar): todas as categorias e o histórico do que se repete\n    const allCategories = useCategories(undefined);\n    const suggestions = useTransactionSuggestions(open && !isEdit);\n"
            ],
            [
                "        setType(next);\n",
                "        setType(next);\n        setFormError(null);\n    }\n\n    /** Preenche o formulário com o que o lançamento rápido entendeu; o resto fica como está. */\n    function applyDraft(draft: QuickDraft) {\n        const nextType = draft.type ?? type;\n        const nextKind = nextType === 'INCOME' ? 'INCOME' : 'EXPENSE';\n        setType(nextType);\n        if (draft.amount !== undefined) setAmount(formatAmountInput(draft.amount));\n        if (draft.description) setDescription(draft.description);\n        if (draft.date) setDate(draft.date);\n        if (draft.accountId) setAccountId(draft.accountId);\n        if (draft.destinationAccountId) setDestinationAccountId(draft.destinationAccountId);\n        if (draft.categoryId) setCategoryId(draft.categoryId);\n        else if (nextKind !== kind) setCategoryId('');\n        setInstallments(nextType === 'EXPENSE' ? (draft.installments ?? 1) : 1);\n"
            ],
            [
                "                </p>\n            )}\n",
                "                </p>\n            )}\n\n            {!isEdit && (\n                <QuickEntry\n                    accounts={accounts.data ?? []}\n                    categories={allCategories.data ?? []}\n                    shortcuts={suggestions.data?.shortcuts ?? []}\n                    history={suggestions.data?.history ?? []}\n                    onApply={applyDraft}\n                />\n            )}\n"
            ]
        ]
    },
    {
        "file": "src/core/domain/transaction/transaction.types.ts",
        "reps": [
            [
                "    invoiceMonth?: string | null;\n}",
                "    invoiceMonth?: string | null;\n}\n\n/** Lançamento que a pessoa repete (o servidor agrupa os últimos 4 meses) */\nexport interface TransactionSuggestion {\n    type: TransactionType;\n    description: string;\n    categoryId: string | null;\n    accountId: string;\n    destinationAccountId: string | null;\n    /** O valor que mais se repete */\n    amount: string;\n    /** O mesmo valor na maioria das vezes */\n    sameAmount: boolean;\n    count: number;\n    lastDate: string;\n}\n\nexport interface TransactionSuggestions {\n    /** Atalhos de um toque: repetidos 3 vezes ou mais */\n    shortcuts: TransactionSuggestion[];\n    /** Para o lançamento rápido achar categoria e conta pela descrição */\n    history: TransactionSuggestion[];\n}\n"
            ]
        ]
    },
    {
        "file": "src/core/domain/transaction/transaction.repository.interface.ts",
        "reps": [
            [
                "    TransactionScope,\n",
                "    TransactionScope,\n    TransactionSuggestions,\n"
            ],
            [
                "    summary(month: string): Promise<MonthSummary>;\n",
                "    summary(month: string): Promise<MonthSummary>;\n    suggestions(): Promise<TransactionSuggestions>;\n"
            ]
        ]
    },
    {
        "file": "src/infrastructure/repositories/transaction.repository.ts",
        "reps": [
            [
                "    TransactionScope,\n",
                "    TransactionScope,\n    TransactionSuggestions,\n"
            ],
            [
                "\n    async create(input: TransactionInput) {\n",
                "\n    async suggestions() {\n        const { data } = await apiClient.get<TransactionSuggestions>('/transactions/suggestions');\n        return data;\n    }\n\n    async create(input: TransactionInput) {\n"
            ]
        ]
    },
    {
        "file": "src/hooks/transactions/use-transactions.ts",
        "reps": [
            [
                "    summary: (month: string) => ['transactions', 'summary', month] as const,\n",
                "    summary: (month: string) => ['transactions', 'summary', month] as const,\n    suggestions: ['transactions', 'suggestions'] as const,\n"
            ],
            [
                "        placeholderData: keepPreviousData,\n",
                "        placeholderData: keepPreviousData,\n    });\n}\n\n/** Atalhos e histórico do lançamento rápido; atualiza junto com os lançamentos. */\nexport function useTransactionSuggestions(enabled = true) {\n    const { transaction } = useRepositories();\n    return useQuery({\n        queryKey: transactionKeys.suggestions,\n        queryFn: () => transaction.suggestions(),\n        enabled,\n        staleTime: 5 * 60 * 1000,\n"
            ]
        ]
    },
    {
        "file": "next.config.ts",
        "reps": [
            [
                " * o endereço completo não vaza para outros sites e câmera, microfone e localização ficam\n * desligados.\n",
                " * o endereço completo não vaza para outros sites, câmera e localização ficam desligadas e o\n * microfone só funciona no próprio site (ditado do lançamento rápido).\n"
            ],
            [
                "  { key: \"Permissions-Policy\", value: \"camera=(), microphone=(), geolocation=()\" },\n",
                "  // Microfone só para o próprio site: o lançamento rápido aceita ditado por voz\n  { key: \"Permissions-Policy\", value: \"camera=(), microphone=(self), geolocation=()\" },\n"
            ]
        ]
    }
];
// Confere tudo antes de gravar: se um trecho não bater, nenhum arquivo muda
const results = [];
for (const { file, reps } of patches) {
    let text = readFileSync(file, 'utf8');
    const crlf = text.includes('\r\n');
    if (crlf) text = text.replace(/\r\n/g, '\n');
    for (const [from, to] of reps) {
        const count = text.split(from).length - 1;
        if (count !== 1) {
            console.error(`${file}: trecho encontrado ${count} vezes (esperado 1). Nada foi alterado.\n${from}`);
            process.exit(1);
        }
        text = text.replace(from, () => to);
    }
    results.push([file, crlf ? text.replace(/\n/g, '\r\n') : text]);
}
for (const [file, text] of results) {
    writeFileSync(file, text);
    console.log('ok', file);
}