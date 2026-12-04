import { useEffect, useState } from 'react';
import { Menu, LogOut, Settings, DoorOpen, MessageSquare, BookOpen, Megaphone, Wrench, Globe } from 'lucide-react';
import SupportInquiryDialog from './SupportInquiryDialog';
import NoticeDialog from './NoticeDialog';
import { hasUnreadNotice, markNoticeRead } from '@/lib/survival/notices';
import GuideBook from './GuideBook';
import { toast } from 'sonner';
import { enableNotifications, notifySupported } from '@/lib/survival/notify';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { getSettings, saveSettings, subscribeSettings, playSfx, haptic, type GameSettings, type VolumeLevel } from '@/lib/survival/gameSettings';
import { useLanguage } from '@/i18n/LanguageContext';
import { LANGUAGE_OPTIONS } from '@/i18n/types';

interface Props {
  onExit?: () => void;
  onLogout?: () => Promise<void> | void;
  loggedIn?: boolean;
  onRestoreSave?: () => Promise<unknown>;
  onOpenSaveEditor?: () => void;
  trigger?: React.ReactNode;
  tutorialCompleted?: boolean;
  onToggleTutorial?: (wantsTutorial: boolean) => void;
}

export function useGameSettings() {
  const [s, setS] = useState<GameSettings>(getSettings);
  useEffect(() => subscribeSettings(setS), []);
  return s;
}

export default function GameMenu({
  onExit = () => window.history.back(),
  onLogout = () => {},
  loggedIn = false,
  onRestoreSave,
  onOpenSaveEditor,
  trigger,
  tutorialCompleted,
  onToggleTutorial,
}: Props) {
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [unread, setUnread] = useState(hasUnreadNotice);
  const { lang, setLang, t } = useLanguage();
  const s = useGameSettings();
  const Row = ({ label, hint, k }: { label: string; hint: string; k: 'bgm' | 'sfx' | 'haptic' | 'winter' }) => (
    <label className="flex min-h-11 items-center justify-between gap-3">
      <span className="min-w-0"><b className="block text-sm leading-tight">{label}</b><span className="text-xs text-muted-foreground">{hint}</span></span>
      <Switch checked={s[k]} onCheckedChange={(v) => { saveSettings({ [k]: v }); if (k === 'sfx' && v) playSfx('notify'); if (k === 'haptic' && v) haptic(80); }} />
    </label>
  );
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger ?? (
            <button type="button" aria-label={t('menu.open')} className="pixel-btn relative flex h-11 w-11 items-center justify-center bg-card"><Menu className="!h-6 !w-6" />{unread && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-destructive" />}</button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="font-pixel">
          <DropdownMenuItem className="min-h-11" onSelect={onExit}><DoorOpen className="mr-2 !h-5 !w-5" />{t('settings.menuExit')}</DropdownMenuItem>
          {onOpenSaveEditor && (
            <DropdownMenuItem className="min-h-11 text-amber-400 font-bold" onSelect={onOpenSaveEditor}>
              <Wrench className="mr-2 !h-5 !w-5 text-amber-400" />
              {t('settings.menuSaveEditor')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="min-h-11" onSelect={() => { setNoticeOpen(true); markNoticeRead(); setUnread(false); }}><Megaphone className="mr-2 !h-5 !w-5" />{t('settings.menuNotice')}{unread && <span className="ml-2 h-2 w-2 rounded-full bg-destructive" />}</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" onSelect={() => setGuideOpen(true)}><BookOpen className="mr-2 !h-5 !w-5" />{t('settings.menuGuide')}</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" onSelect={() => setSettingsOpen(true)}><Settings className="mr-2 !h-5 !w-5" />{t('settings.menuSettings')}</DropdownMenuItem>
          {loggedIn && <DropdownMenuItem className="min-h-11 text-destructive" onSelect={() => setConfirmLogout(true)}><LogOut className="mr-2 !h-5 !w-5" />{t('settings.menuLogout')}</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmLogout} onOpenChange={setConfirmLogout}>
        <AlertDialogContent className="font-pixel">
          <AlertDialogHeader><AlertDialogTitle>{t('settings.logoutConfirmTitle')}</AlertDialogTitle></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">{t('settings.logoutNo')}</AlertDialogCancel>
            <AlertDialogAction className="min-h-11" onClick={() => void onLogout()}>{t('settings.logoutYes')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="font-pixel max-h-[88dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t('settings.title')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {/* Language Switcher Section at Top of Settings */}
            <div className="rounded-lg border-2 border-[#8b5a2b] bg-[#2b1d14]/90 p-2.5 text-amber-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <b className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
                  <Globe className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>{t('lang.title')}</span>
                </b>
                <span className="text-[10px] text-amber-200/75 truncate">{t('lang.hint')}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = lang === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setLang(opt.code);
                        playSfx('notify');
                      }}
                      className={`pixel-btn min-h-10 rounded px-2 py-1.5 text-xs font-bold whitespace-nowrap truncate transition-colors ${
                        active
                          ? 'border-2 border-amber-300 bg-amber-500 text-stone-950 shadow'
                          : 'border border-[#5c3a1e] bg-[#1c130d] text-amber-100 hover:bg-[#3a2618]'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {onToggleTutorial && (
              <div className="flex min-h-11 items-center justify-between gap-3 rounded bg-amber-950/20 border border-amber-600/30 p-2.5">
                <div className="min-w-0">
                  <b className="block text-sm text-amber-300 leading-tight">{t('settings.tutorialTitle')}</b>
                  <span className="text-xs text-muted-foreground">
                    {tutorialCompleted ? t('settings.tutorialDone') : t('settings.tutorialActive')}
                  </span>
                </div>
                <Switch
                  checked={!tutorialCompleted}
                  onCheckedChange={(checked) => {
                    onToggleTutorial(checked);
                    if (checked) {
                      setSettingsOpen(false);
                    }
                  }}
                />
              </div>
            )}
            <Row k="bgm" label={t('settings.bgm')} hint={t('settings.bgmHint')} />
            <Row k="sfx" label={t('settings.sfx')} hint={t('settings.sfxHint')} />
            <div>
              <b className="text-sm">{t('settings.volume')}</b>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {(['S', 'M', 'L'] as VolumeLevel[]).map((v) => (
                  <button key={v} type="button" aria-pressed={s.volume === v} onClick={() => { saveSettings({ volume: v }); playSfx('notify'); }}
                    className={`pixel-btn min-h-11 text-sm ${s.volume === v ? 'bg-primary text-primary-foreground' : 'bg-card'}`}>{v}</button>
                ))}
              </div>
            </div>
            <Row k="winter" label={t('settings.winter')} hint={t('settings.winterHint')} />
            <Row k="haptic" label={t('settings.haptic')} hint={t('settings.hapticHint')} />
            <label className="flex min-h-11 items-center justify-between gap-3">
              <span className="min-w-0"><b className="block text-sm leading-tight">{t('settings.notify')}</b><span className="text-xs text-muted-foreground">{t('settings.notifyHint')}</span></span>
              <Switch checked={s.notify} onCheckedChange={async (v) => {
                if (!v) { saveSettings({ notify: false }); return; }
                if (!notifySupported()) { toast.error(t('settings.notifyUnsupported')); return; }
                if (!(await enableNotifications())) toast.error(t('settings.notifyDenied'));
                else toast.success(t('settings.notifyEnabled'));
              }} />
            </label>
            {onOpenSaveEditor && (
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenSaveEditor();
                }}
                className="pixel-btn flex min-h-11 w-full items-center justify-center gap-2 bg-amber-950/60 border border-amber-600/60 text-amber-300 hover:text-white text-sm"
              >
                <Wrench className="!h-5 !w-5 text-amber-400 shrink-0" />
                <span className="truncate">{t('settings.saveManager')}</span>
              </button>
            )}
            <button type="button" onClick={() => { setSettingsOpen(false); setSupportOpen(true); }} className="pixel-btn flex min-h-11 w-full items-center justify-center gap-2 bg-card text-sm"><MessageSquare className="!h-5 !w-5 shrink-0" />{t('settings.support')}</button>
          </div>
        </DialogContent>
      </Dialog>
      <SupportInquiryDialog open={supportOpen} onOpenChange={setSupportOpen} />
      <GuideBook open={guideOpen} onOpenChange={setGuideOpen} />
      <NoticeDialog open={noticeOpen} onOpenChange={setNoticeOpen} />
    </>
  );
}
