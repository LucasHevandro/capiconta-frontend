// Ajusta as classes que não funcionariam no tema escuro. Rode uma vez na raiz do frontend:
//   node aplicar-tema-escuro.mjs
// e depois apague este arquivo.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// "forest" usado como cor de texto/contorno vira "brand-strong" (verde-escuro no claro, verde-claro no escuro).
// Fica como está quando está sobre o lime (ex.: botão "+"), onde o texto escuro é o certo nos dois temas.
function fixClassString(str) {
    if (str.includes('bg-lime')) return str;
    return str
        .replace(/(?<![\w-])hover:text-forest(?![\w-])/g, 'hover:text-brand-strong')
        .replace(/(?<![\w-])text-forest(?![\w-])/g, 'text-brand-strong')
        .replace(/(?<![\w-])(hover:)?border-forest(?![\w-])/g, (_, hover) => `${hover ?? ''}border-brand-strong`)
        .replace(/(?<![\w-])ring-forest(?![\w-])/g, 'ring-brand-strong');
}

const REPLACE = [
    // Fundos brancos semitransparentes viram a cor de cartão do tema
    ['hover:bg-white/60', 'hover:bg-surface/60'],
    ['hover:bg-white/70', 'hover:bg-surface/70'],
    ['bg-white/70 px-3 font-semibold hover:bg-white', 'bg-surface/70 px-3 font-semibold hover:bg-surface'],
    // Anel da cor escolhida: o espaço em volta acompanha o fundo do cartão
    ["color === c && 'ring-2 ring-brand-strong ring-offset-2'", "color === c && 'ring-2 ring-brand-strong ring-offset-2 ring-offset-surface'"],
    ["color === c && 'ring-2 ring-ink ring-offset-2'", "color === c && 'ring-2 ring-ink ring-offset-2 ring-offset-surface'"],
    // Cores escolhidas muito escuras (ex.: verde-floresta) ganham um contorno no tema escuro
    [
        '<span className="h-7 w-1.5 shrink-0 rounded-full" style={{ background: cardColor(card.color) }}',
        '<span className="h-7 w-1.5 shrink-0 rounded-full dark:ring-1 dark:ring-white/25" style={{ background: cardColor(card.color) }}',
    ],
    [
        '<span className="mt-1 h-7 w-1.5 shrink-0 rounded-full" style={{ background: goalColor(goal.color) }}',
        '<span className="mt-1 h-7 w-1.5 shrink-0 rounded-full dark:ring-1 dark:ring-white/25" style={{ background: goalColor(goal.color) }}',
    ],
    [
        '<span className="size-2.5 shrink-0 rounded-full" style={{ background: goalColor(goal.color) }}',
        '<span className="size-2.5 shrink-0 rounded-full dark:ring-1 dark:ring-white/25" style={{ background: goalColor(goal.color) }}',
    ],
    [
        '<span className="block h-full rounded-full" style={{ width: `${pct}%`, background: goalColor(goal.color) }} />',
        '<span className="block h-full rounded-full dark:ring-1 dark:ring-white/25 dark:ring-inset" style={{ width: `${pct}%`, background: goalColor(goal.color) }} />',
    ],
];

function walk(dir) {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(name) ? [path] : [];
    });
}

let count = 0;
for (const file of walk('src')) {
    const original = readFileSync(file, 'utf8');
    const crlf = original.includes('\r\n');
    let text = crlf ? original.replace(/\r\n/g, '\n') : original;
    // Só mexe dentro de strings (é onde ficam as classes)
    text = text.replace(/'[^'\n]*'|"[^"\n]*"|`[^`\n]*`/g, fixClassString);
    for (const [from, to] of REPLACE) text = text.split(from).join(to);
    if (crlf) text = text.replace(/\n/g, '\r\n');
    if (text !== original) {
        writeFileSync(file, text);
        count++;
        console.log('alterado:', file);
    }
}
console.log(`\n${count} arquivos alterados.`);