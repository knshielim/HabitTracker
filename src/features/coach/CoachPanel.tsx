import { readLastBackup } from '@/lib/backup';
import { useReducedMotion } from 'framer-motion';
import { SendHorizontal, ShieldCheck, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { Hills, SproutDoodle } from '@/components/Doodles';
import { Input } from '@/components/ui/input';
import { useToday } from '@/hooks/useToday';
import { PROVIDERS } from '@/lib/ai';
import { askCoach, summarizeForLLM } from '@/lib/insights/coach';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { selectActive, useData, useSettings, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { RichText } from './RichText';

export const INITIAL_FOLLOW_UPS = ["What's my best habit?", 'How did I do last week?', 'When do I usually skip?', 'Any suggestions?'];

interface Message {
  id: number;
  role: 'user' | 'coach';
  text: string;
  source?: 'offline' | 'ai';
}

let nextId = 1;

export default function CoachPanel() {
  const open = useUI((s) => s.coach);
  const data = useData();
  const settings = useSettings();
  const today = useToday();
  const reduce = useReducedMotion();
  const aiOn = settings.ai.enabled && !!settings.ai.apiKey.trim();
  const provider = PROVIDERS[settings.ai.provider];

  const [messages, setMessages] = useState<Message[]>(() => [
    {
      id: nextId++,
      role: 'coach',
      source: 'offline',
      text: `Hi ${data.profile.name || 'there'}! 👋 I'm your Sprig coach. Ask me about your streaks, your best days, or what to focus on next — I'm here to cheer you on.`,
    },
  ]);
  const [followUps, setFollowUps] = useState<string[]>(INITIAL_FOLLOW_UPS);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, busy, reduce]);

  const send = useCallback(
    async (raw: string) => {
      const question = raw.trim();
      if (!question || busy) return;
      setInput('');
      setMessages((m) => [...m, { id: nextId++, role: 'user', text: question }]);
      setBusy(true);
      // Read fresh state at send time so answers reflect the latest check-ins.
      const fresh = selectActive(useStore.getState());
      const offline = askCoach(question, fresh, today, { lastBackup: readLastBackup(), now: Date.now() });
      const reply = (text: string, source: Message['source']) => {
        setMessages((m) => [...m, { id: nextId++, role: 'coach', text, source }]);
        setFollowUps(offline.followUps.length ? offline.followUps : INITIAL_FOLLOW_UPS);
        setBusy(false);
      };

      if (aiOn) {
        abortRef.current?.abort();
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        try {
          const text = await provider.ask({
            question,
            summary: summarizeForLLM(fresh, today, settings.ai.shareNotes),
            apiKey: settings.ai.apiKey,
            model: settings.ai.model,
            signal: ctrl.signal,
          });
          if (!ctrl.signal.aborted) reply(text, 'ai');
        } catch {
          if (ctrl.signal.aborted) return;
          toast({ title: `${provider.label} is unavailable`, description: 'Answered with the offline coach instead.', emoji: '⚠️' });
          reply(offline.text, 'offline');
        }
        return;
      }
      // A short, natural pause before the offline coach answers.
      timerRef.current = window.setTimeout(() => reply(offline.text, 'offline'), reduce ? 0 : 350);
    },
    [busy, today, aiOn, provider, settings.ai.shareNotes, settings.ai.apiKey, settings.ai.model, reduce],
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const close = () => useUI.getState().set({ coach: false });

  return (
    <Dialog open={open} onOpenChange={(o) => useUI.getState().set({ coach: o })}>
      <SheetContent
        side="right"
        title="Ask your coach"
        description={
          aiOn ? (
            <span className="inline-flex items-center gap-1"><Sparkles className="size-3.5 text-primary" aria-hidden /> Enhanced with Google Gemini (optional)</span>
          ) : (
            <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3.5 text-success" aria-hidden /> Runs privately on your device</span>
          )
        }
      >
        <div className="flex h-full flex-col">
          <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation with your coach" className="relative flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m) => (
              <div key={m.id} className={cn('flex gap-2', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                {m.role === 'coach' && (
                  <CoachAvatar className="mt-0.5" />
                )}
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                    m.role === 'user' ? 'rounded-br-md bg-primary text-primary-fg' : 'rounded-bl-md bg-surface-2 text-fg',
                  )}
                >
                  <span className="sr-only">{m.role === 'user' ? 'You said:' : 'Coach:'} </span>
                  {m.source === 'ai' && <span className="mb-1 block text-[11px] font-semibold text-primary">✨ Gemini</span>}
                  <RichText text={m.text} />
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2" role="status">
                <CoachAvatar />
                <span className="inline-flex gap-1 rounded-2xl rounded-bl-md bg-surface-2 px-3.5 py-3" aria-hidden>
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="size-1.5 animate-bounce rounded-full bg-fg-subtle motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </span>
                <span className="sr-only">Coach is typing…</span>
              </div>
            )}
            <div ref={endRef} />
            {messages.length <= 1 && !busy && (
              // A quiet garden fills the empty space until the conversation gets going.
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center" aria-hidden>
                <SproutDoodle className="size-14 opacity-70" />
                <Hills className="-mt-3 h-16 w-full" fade />
              </div>
            )}
          </div>

          <div className="border-t border-border px-4 pb-4 pt-3">
            {followUps.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Suggested questions" role="group">
                {followUps.map((f) => (
                  <button
                    key={f}
                    type="button"
                    disabled={busy}
                    onClick={() => void send(f)}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-fg-muted transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary disabled:opacity-50"
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <label htmlFor="coach-input" className="sr-only">Ask your coach a question</label>
              <Input
                id="coach-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your habits…"
                autoComplete="off"
                maxLength={300}
              />
              <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Send">
                <SendHorizontal aria-hidden />
              </Button>
            </form>
            <p className="mt-3 text-xs text-fg-subtle">
              {aiOn
                ? `Questions and a short stats summary${settings.ai.shareNotes ? ' (including recent notes)' : ''} are sent directly from your browser to ${provider.label}. `
                : 'Your coach runs entirely on your device — nothing leaves your browser. '}
              <Link to="/settings#ai" onClick={close} className="font-medium text-primary underline-offset-2 hover:underline">
                {aiOn ? 'Manage AI settings' : 'Optionally connect Gemini'}
              </Link>
            </p>
          </div>
        </div>
      </SheetContent>
    </Dialog>
  );
}

/** The coach's face: a sprout in a soft leaf-green circle, the same doodle that grows across the app. */
function CoachAvatar({ className }: { className?: string }) {
  return (
    <span className={cn('inline-grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft', className)} aria-hidden>
      <SproutDoodle className="size-5" />
    </span>
  );
}
