import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DialogHeader, DialogTitle } from '@/components/ui/dialog';
import CharacterSprite from './CharacterSprite';
import shamanArt from '@/assets/survival/npc-shaman.png';
import mercArt from '@/assets/survival/npc-mercenary.png';
import { useLanguage } from '@/i18n/LanguageContext';

type DialoguePhase = 'phase1_meet' | 'phase1_mute' | 'phase2_huhakacha';
interface DialoguePageDef {
  speaker: 'shaman' | 'hero' | 'mercenary';
  textKey: string;
  asideKey?: string;
}

const DIALOGUES: Record<DialoguePhase, { titleKey: string; finishKey: string; pages: DialoguePageDef[] }> = {
  phase1_meet: {
    titleKey: 'dlg.phase1_meet.title',
    finishKey: 'dlg.phase1_meet.finish',
    pages: [
      { speaker: 'shaman', textKey: 'dlg.phase1_meet.p1' },
      { speaker: 'shaman', textKey: 'dlg.phase1_meet.p2' },
    ],
  },
  phase1_mute: {
    titleKey: 'dlg.phase1_mute.title',
    finishKey: 'dlg.phase1_mute.finish',
    pages: [
      { speaker: 'hero', textKey: 'dlg.phase1_mute.p1', asideKey: 'dlg.phase1_mute.p1Aside' },
      { speaker: 'shaman', textKey: 'dlg.phase1_mute.p2' },
      { speaker: 'shaman', textKey: 'dlg.phase1_mute.p3' },
      { speaker: 'shaman', textKey: 'dlg.phase1_mute.p4' },
      { speaker: 'shaman', textKey: 'dlg.phase1_mute.p5' },
    ],
  },
  phase2_huhakacha: {
    titleKey: 'dlg.phase2_huhakacha.title',
    finishKey: 'dlg.phase2_huhakacha.finish',
    pages: [
      { speaker: 'mercenary', textKey: 'dlg.phase2_huhakacha.p1' },
      { speaker: 'mercenary', textKey: 'dlg.phase2_huhakacha.p2' },
      { speaker: 'mercenary', textKey: 'dlg.phase2_huhakacha.p3' },
    ],
  },
};

export function TutorialDialogue({ phase, onFinish }: { phase: DialoguePhase; onFinish: () => void }) {
  const { tTut } = useLanguage();
  const [index, setIndex] = useState(0);
  const dialogue = DIALOGUES[phase];
  const page = dialogue.pages[index];
  if (!page) return null;
  const last = index === dialogue.pages.length - 1;
  const speaker =
    page.speaker === 'hero'
      ? tTut('speaker.hero')
      : page.speaker === 'shaman'
        ? tTut('speaker.shaman')
        : tTut('speaker.huhakacha');

  return (
    <div className="space-y-4 text-foreground">
      <DialogHeader>
        <DialogTitle className="pr-6 text-base text-foreground">{tTut(dialogue.titleKey)}</DialogTitle>
      </DialogHeader>
      <div className="flex items-end gap-3">
        {page.speaker === 'hero' ? (
          <CharacterSprite action="idle" height={80} />
        ) : (
          <img src={page.speaker === 'shaman' ? shamanArt : mercArt} alt={speaker} className="pixelated h-24 w-16 shrink-0 object-contain" />
        )}
        <span className="pb-2 text-sm font-bold text-foreground">{speaker}</span>
      </div>
      <div aria-live="polite" className="min-h-36 border-y border-border py-4">
        <p data-tutorial-dialogue className="text-base font-medium leading-relaxed text-foreground">“{tTut(page.textKey)}”</p>
        {page.asideKey && <p className="mt-3 text-sm leading-relaxed text-foreground">({tTut(page.asideKey)})</p>}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" disabled={index === 0} aria-label={tTut('tut.prevLine')} title={tTut('tut.prevLine')} className="h-11 w-11 shrink-0" onClick={() => setIndex(i => Math.max(0, i - 1))}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-xs tabular-nums text-muted-foreground">{index + 1} / {dialogue.pages.length}</span>
        <Button className="ml-auto min-h-11 min-w-0 text-sm" onClick={() => last ? onFinish() : setIndex(i => i + 1)}>
          {last ? tTut(dialogue.finishKey) : tTut('tut.next')}<ChevronRight className="ml-1 h-4 w-4 shrink-0" />
        </Button>
      </div>
    </div>
  );
}