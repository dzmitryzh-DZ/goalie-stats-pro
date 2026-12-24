// Единая палитра и типографика для всех страниц.
// Раньше svColor была скопирована в 4 файла и уже разошлась (SeasonsPage),
// поэтому все цвета статистики живут здесь.

// Ледяной синий — интерактив и худшая зона (совпадает с токеном --acc из index.css)
export const ACCENT = 'rgb(82,156,255)';
export const INK = '#e8eef8';

// 7 ступеней SV%: зелёный → лайм → жёлтый → янтарь → оранж → красный
export const svColor = (v: number) =>
  v >= 95 ? '#4ade80' :
  v >= 92 ? '#a3e635' :
  v >= 89 ? '#fde047' :
  v >= 86 ? '#fbbf24' :
  v >= 83 ? '#fb923c' :
  v >= 80 ? '#f87171' :
  '#ef4444';

// Цвет количества пропущенных за период: 0 — зелёный, дальше теплее
export const gaColor = (n: number) =>
  n === 0 ? '#4ade80' :
  n === 1 ? '#fbbf24' :
  n === 2 ? '#fb923c' :
  '#f87171';

// Контрастный цвет текста поверх цветной плашки — по яркости фона:
// на зелёных/жёлтых ступенях тёмный, на оранжевых/красных — белый
export function inkOn(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 140 ? '#0a0f1c' : '#ffffff';
}

// Микро-подпись над числом / под контролом
export const MICRO = 'text-[11px] uppercase tracking-[0.12em] text-mut font-semibold';

// Заголовок секции внутри страницы: крупнее и контрастнее микро-подписей,
// чтобы у блоков была видна иерархия «заголовок → данные»
export const HEAD = 'text-xs uppercase tracking-[0.14em] font-bold text-ink/80';

// Бейдж «экспериментальная функция» — рядом с Index, пока методику дорабатываем
export const EXP = 'text-[8px] font-black uppercase tracking-wider px-1 py-[1px] rounded align-middle bg-acc/15 text-acc border border-acc/20';
export const EXP_TITLE = 'Экспериментальная метрика: взвешенный индекс по методике «зона × тип броска». Веса и маппинги будут дорабатываться.';
