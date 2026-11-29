import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DialogHeader, DialogTitle } from '@/components/ui/dialog';
import CharacterSprite from './CharacterSprite';
import shamanArt from '@/assets/survival/npc-shaman.png';
import mercArt from '@/assets/survival/npc-mercenary.png';

type DialoguePhase = 'phase1_meet' | 'phase1_mute' | 'phase2_huhakacha';
interface DialoguePage {
  speaker: 'shaman' | 'hero' | 'mercenary';
  text: string;
  aside?: string;
}

const DIALOGUES: Record<DialoguePhase, { title: string; finishLabel: string; pages: DialoguePage[] }> = {
  phase1_meet: {
    title: '떠돌이 주술사와의 첫 만남',
    finishLabel: '고개를 끄덕인다',
    pages: [
      { speaker: 'shaman', text: '허허… 험상궂은 원시의 숲에서 꽤나 강해 보이는 젊은이를 만났군.' },
      { speaker: 'shaman', text: '뼈마디가 시려 그러니, 자네가 피운 이 모닥불 곁에 잠시 머물러도 되겠나?' },
    ],
  },
  phase1_mute: {
    title: '말하지 못하는 젊은이',
    finishLabel: '주술사의 제안 수락하기',
    pages: [
      { speaker: 'hero', text: '우우우…? 크르르…!', aside: '말을 하려 해도 웅얼거리는 소리만 나온다…' },
      { speaker: 'shaman', text: '응? 자네… 아직 말을 하지 못하는 겐가?' },
      { speaker: 'shaman', text: '그런데… 자네에게 신비한 기운이 느껴진단 말이지.' },
      { speaker: 'shaman', text: '허허, 잘됐네! 곁에 머무는 값으로 자네에게 말과 도구, 그리고 이 험한 세상에서 살아남는 법을 하나씩 가르쳐 주지.' },
      { speaker: 'shaman', text: '주술사 천막에서 생존 퀘스트를 하나씩 해 보게. 말하는 법과 문명 기술을 차근차근 배울 수 있을 걸세.' },
    ],
  },
  phase2_huhakacha: {
    title: "용병 교관 '후하카차'의 등장",
    finishLabel: '친구 소개받기',
    pages: [
      { speaker: 'mercenary', text: "아! 새로운 얼굴들이군, 반갑네. 나는 용병들을 이끌고 훈련시키는 '후하카차'라고 한다." },
      { speaker: 'mercenary', text: '자네가 거점에 혼자 있을 때, 누군가 대신 사냥과 채집을 해준다면 좋겠지?' },
      { speaker: 'mercenary', text: '내가 마침 자네에게 딱 필요한 친구를 소개시켜 주겠네.' },
    ],
  },
};

export function TutorialDialogue({ phase, onFinish }: { phase: DialoguePhase; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const dialogue = DIALOGUES[phase];
  const page = dialogue.pages[index];
  if (!page) return null;
  const last = index === dialogue.pages.length - 1;
  const speaker = page.speaker === 'hero' ? '나 (생존자)' : page.speaker === 'shaman' ? '떠돌이 주술사' : "용병 교관 '후하카차'";

  return (
    <div className="space-y-4 text-foreground">
      <DialogHeader>
        <DialogTitle className="pr-6 text-base text-foreground">{dialogue.title}</DialogTitle>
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
        <p data-tutorial-dialogue className="text-base font-medium leading-relaxed text-foreground">“{page.text}”</p>
        {page.aside && <p className="mt-3 text-sm leading-relaxed text-foreground">({page.aside})</p>}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" disabled={index === 0} aria-label="이전 대사" title="이전 대사" className="h-11 w-11 shrink-0" onClick={() => setIndex(i => Math.max(0, i - 1))}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-xs tabular-nums text-muted-foreground">{index + 1} / {dialogue.pages.length}</span>
        <Button className="ml-auto min-h-11 min-w-0 text-sm" onClick={() => last ? onFinish() : setIndex(i => i + 1)}>
          {last ? dialogue.finishLabel : '다음'}<ChevronRight className="ml-1 h-4 w-4 shrink-0" />
        </Button>
      </div>
    </div>
  );
}