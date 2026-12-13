import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import { GEMINI_MODELS, testConnection } from '@/lib/ai';
import type { AiSettings } from '@/lib/types';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n/en';
import { useSettings, useStore } from '@/store/store';
import { ToggleRow } from './pickers';
import { Divider, Section } from './Section';

export const AI_KEY_URL = 'https://aistudio.google.com/apikey';

export function AiSection() {
  const c = t.settings.ai;
  const ai = useSettings().ai;
  const updateSettings = useStore((s) => s.updateSettings);
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const setAi = (patch: Partial<AiSettings>) => updateSettings({ ai: { ...ai, ...patch } });

  const runTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      setResult(await testConnection(ai.apiKey, ai.model));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Section id="ai" title={c.title} subtitle={c.subtitle} icon={Bot}>
      <ToggleRow
        label={c.enableLabel}
        description={c.enableDescription}
        checked={ai.enabled}
        onCheckedChange={(enabled) => setAi({ enabled })}
      />
      <div
        className={cn('space-y-5 transition-opacity', !ai.enabled && 'opacity-60')}
        aria-disabled={!ai.enabled || undefined}
      >
        <Divider />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={c.provider}>
            {(p) => (
              <Select
                {...p}
                value={ai.provider}
                disabled={!ai.enabled}
                onChange={() => setAi({ provider: 'gemini' })}
              >
                <option value="gemini">{c.providerGemini}</option>
              </Select>
            )}
          </Field>
          <Field label={c.model}>
            {(p) => (
              <Select
                {...p}
                value={ai.model}
                disabled={!ai.enabled}
                onChange={(e) => setAi({ model: e.target.value })}
              >
                {GEMINI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field
          label={c.keyLabel}
          hint={
            <>
              {c.keyHintPrefix}{' '}
              <a
                href={AI_KEY_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-primary underline-offset-2 hover:underline"
              >
                {c.keyHintLink} <ExternalLink className="size-3" aria-hidden />
              </a>
            </>
          }
        >
          {(p) => (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
                  aria-hidden
                />
                <Input
                  {...p}
                  type={show ? 'text' : 'password'}
                  value={ai.apiKey}
                  disabled={!ai.enabled}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={c.keyPlaceholder}
                  className="pl-9 font-mono"
                  onChange={(e) => {
                    setAi({ apiKey: e.target.value.trim() });
                    setResult(null);
                  }}
                />
              </div>
              <Button
                variant="secondary"
                size="icon"
                disabled={!ai.enabled}
                onClick={() => setShow((v) => !v)}
                aria-label={show ? c.hideKey : c.showKey}
                aria-pressed={show}
              >
                {show ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              </Button>
            </div>
          )}
        </Field>
        <div className="flex gap-3 rounded-lg border border-border bg-surface-2 p-3 text-xs text-fg-muted">
          <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p>{c.keyStorage}</p>
        </div>
        <ToggleRow
          label={c.shareNotesLabel}
          description={c.shareNotesDescription}
          checked={ai.shareNotes}
          disabled={!ai.enabled}
          onCheckedChange={(shareNotes) => setAi({ shareNotes })}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => void runTest()}
            disabled={!ai.enabled || testing || !ai.apiKey}
          >
            {testing ? <Loader2 className="animate-spin" aria-hidden /> : <Bot aria-hidden />}
            {testing ? c.testing : c.test}
          </Button>
          <div role="status" aria-live="polite" className="min-w-0 text-sm">
            {result && (
              <span
                className={cn(
                  'inline-flex items-start gap-1.5',
                  result.ok ? 'text-success-strong' : 'text-danger-strong',
                )}
              >
                {result.ok ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                )}
                <span className="break-words">{result.message}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
