// node patch-investimentos-fe-3.mjs  (rodar na raiz do capiconta-frontend)
import { readFileSync, writeFileSync } from 'node:fs';
const patches = [
    {
        "file": "src/app/(app)/investimentos/investments-view.tsx",
        "reps": [
            [
                "import { NewInvestmentDialog } from './new-investment-dialog';\n",
                "import { NewInvestmentDialog } from './new-investment-dialog';\nimport { AssetDetailDialog } from './asset-detail-dialog';\n"
            ],
            [
                "    const [creating, setCreating] = useState(false);\n",
                "    const [creating, setCreating] = useState(false);\n    const [openId, setOpenId] = useState<string | null>(null);\n"
            ],
            [
                "                            <AssetRow key={i.id} investment={i} />\n",
                "                            <AssetRow key={i.id} investment={i} onOpen={() => setOpenId(i.id)} />\n"
            ],
            [
                "            {creating && <NewInvestmentDialog onClose={() => setCreating(false)} />}\n",
                "            {creating && <NewInvestmentDialog onClose={() => setCreating(false)} />}\n            {openId && <AssetDetailDialog investmentId={openId} onClose={() => setOpenId(null)} />}\n"
            ],
            [
                "function AssetRow({ investment }: { investment: Investment }) {\n",
                "function AssetRow({ investment, onOpen }: { investment: Investment; onOpen: () => void }) {\n"
            ],
            [
                "        <li className=\"flex min-h-16 items-center gap-3 border-b border-divider py-3 last:border-b-0\">\n",
                "        <li className=\"border-b border-divider last:border-b-0\">\n            <button\n                type=\"button\"\n                onClick={onOpen}\n                className=\"flex min-h-16 w-full items-center gap-3 py-3 text-left hover:text-brand\"\n            >\n"
            ],
            [
                "            </span>\n        </li>\n",
                "            </span>\n            </button>\n        </li>\n"
            ]
        ]
    },
    {
        "file": "src/app/(app)/investimentos/new-investment-dialog.tsx",
        "reps": [
            [
                "import { isCardAccount, isInvestmentAccount } from '@/core/domain/account/account.types';\n",
                ""
            ],
            [
                "import type { CreateInvestmentInput, FixedIncomeIndexer, InvestmentKind } from '@/core/domain/investment/investment.types';\n",
                "import type { CreateInvestmentInput, FixedIncomeIndexer, InvestmentKind } from '@/core/domain/investment/investment.types';\nimport { cashAccountsOf, pillClass as pill } from './shared';\n"
            ],
            [
                "\nconst pill = (active: boolean) =>\n    cn(\n        'h-9 rounded-full border px-3.5 text-[13px] font-semibold',\n        active\n            ? 'border-forest bg-forest text-white dark:border-brand dark:bg-brand dark:text-forest'\n            : 'border-field bg-surface hover:border-brand-strong',\n    );\n",
                ""
            ],
            [
                "    const cashAccounts = (accounts.data ?? []).filter((a) => !isCardAccount(a) && !isInvestmentAccount(a) && !a.archived);\n",
                "    const cashAccounts = cashAccountsOf(accounts.data);\n"
            ]
        ]
    },
    {
        "file": "src/lib/investments.ts",
        "reps": [
            [
                "    return Math.round(value * factor) / factor;\n}\n",
                "    return Math.round(value * factor) / factor;\n}\n\n/** Resultado contando os proventos recebidos: (valor − custo + proventos) / custo, em %. */\nexport function resultWithIncomes(investment: Investment): number | null {\n    const invested = Number(investment.position.invested);\n    if (investment.position.value === null || invested <= 0) return null;\n    const gain = Number(investment.position.value) - invested + Number(investment.position.incomes);\n    return (gain / invested) * 100;\n}\n\n/** Prévia de uma compra: novo preço médio (com as taxas, como o backend calcula). */\nexport function previewBuy(position: { quantity: string | null; invested: string }, quantity: number, price: number, fees = 0) {\n    const heldQty = Number(position.quantity ?? 0);\n    const cost = Number(position.invested) + quantity * price + fees;\n    const totalQty = heldQty + quantity;\n    return { total: Math.round((quantity * price + fees) * 100) / 100, averagePrice: totalQty > 0 ? cost / totalQty : 0 };\n}\n\n/** Prévia de uma venda: o que volta para a conta e o resultado pelo preço médio. */\nexport function previewSell(position: { averagePrice: string | null }, quantity: number, price: number, fees = 0) {\n    const total = Math.round((quantity * price - fees) * 100) / 100;\n    const average = Number(position.averagePrice ?? 0);\n    return { total, result: Math.round((total - quantity * average) * 100) / 100 };\n}\n\n"
            ]
        ]
    },
    {
        "file": "src/lib/investments.test.ts",
        "reps": [
            [
                "    parseDecimal,\n",
                "    parseDecimal,\n    previewBuy,\n    previewSell,\n    resultWithIncomes,\n"
            ],
            [
                "        expect(parseDecimal(',')).toBeNull();\n    });\n});\n",
                "        expect(parseDecimal(',')).toBeNull();\n    });\n});\n\ndescribe('prévias e resultado com proventos', () => {\n    it('resultado com proventos soma o recebido', () => {\n        const withIncomes = { ...base, position: { ...base.position, incomes: '214.80' } };\n        // (4180 − 3724 + 214,80) / 3724 = 18,01%\n        expect(resultWithIncomes(withIncomes)).toBeCloseTo(18.01, 2);\n        expect(resultWithIncomes({ ...base, position: { ...base.position, value: null } })).toBeNull();\n    });\n\n    it('compra: novo preço médio com taxas', () => {\n        const p = previewBuy(base.position, 100, 10.45, 0);\n        expect(p.total).toBe(1045);\n        expect(p.averagePrice).toBeCloseTo((3724 + 1045) / 500, 6); // 9,538\n    });\n\n    it('venda: total menos taxas e resultado pelo preço médio', () => {\n        expect(previewSell(base.position, 100, 10.45, 2)).toEqual({ total: 1043, result: 112 });\n    });\n});\n\n"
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