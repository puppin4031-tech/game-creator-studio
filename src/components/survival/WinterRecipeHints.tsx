import { ArrowRight } from 'lucide-react';
import { ITEMS, type ItemId } from '@/lib/survival/items';
import { BLUEPRINTS } from '@/lib/survival/blueprints';
import { checkInvention, type InventionCategory } from '@/lib/survival/invention';
import { useLanguage } from '@/i18n/LanguageContext';

const icons = import.meta.glob('../../assets/survival/item-*.png', { eager: true, import: 'default' }) as Record<string, string>;
const icon = (id: string) => icons[`../../assets/survival/${ITEMS[id as ItemId]?.sprite}.png`];

/** Picture hints of exact working combinations for the selected category. */
export function WinterRecipeHints({ have, category }: { have: (id: string) => number; category: InventionCategory }) {
  const { tFac, tItem } = useLanguage();
  const list = BLUEPRINTS.filter(b => b.category === category);
  const hintEffect = (cat: InventionCategory, materials: Record<string, number>, ranged?: boolean): string => {
    const r = checkInvention({ category: cat, materials });
    if (!r.ok) return '';
    if (cat === 'weapon') return `${tFac('altarP.hintAtk', { val: Math.round(r.power) })}${ranged ? tFac('altarP.hintRanged') : ''}`;
    if (cat === 'building') return tFac('altarP.hintDef', { val: Math.max(1, Math.round(r.power / 3)) });
    if (cat === 'tool') return tFac('altarP.hintGather', { val: (1 + r.power).toFixed(1) });
    return tFac('altarP.hintLoot', { val: Math.round(r.power * 100) });
  };
  return (
    <div className="space-y-2 rounded border border-border bg-muted/40 p-2">
      <p className="text-xs font-bold">{tFac('altarP.hintsTitle')}</p>
      {list.map(h => (
        <div key={h.name} className="flex items-center gap-1.5">
          {Object.entries(h.materials).map(([id, q]) => {
            const label = tItem(id, ITEMS[id as ItemId]?.name ?? id);
            return (
              <div key={id} className={`flex w-12 flex-col items-center text-[10px] ${have(id) >= q ? '' : 'opacity-40'}`} title={label}>
                <img src={icon(id)} alt={label} className="pixelated h-8 w-8" />
                <span className="truncate max-w-full">{label.split(' ')[0]} {q}</span>
              </div>
            );
          })}
          <ArrowRight className="!h-4 !w-4 shrink-0 text-muted-foreground" />
          <div className="text-xs"><b>{h.name}</b><div className="text-muted-foreground">{tFac(`altarP.cat.${h.category}`)}</div><div className="text-primary">{hintEffect(h.category, h.materials, h.ranged)}</div></div>
        </div>
      ))}
    </div>
  );
}
