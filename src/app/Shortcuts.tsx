import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/misc';
import { toggleTheme } from '@/hooks/useTheme';
import { useUI } from '@/store/ui';
import { DESIGN_NAV, NAV } from './nav';

const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
};

export const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['Ctrl', 'K'], label: 'Open command palette' },
  { keys: ['/'], label: 'Search' },
  { keys: ['N'], label: 'New habit' },
  { keys: ['T'], label: 'Toggle dark mode' },
  { keys: ['C'], label: 'Ask your coach' },
  { keys: ['?'], label: 'Show this cheat sheet' },
  ...[...NAV, DESIGN_NAV].map((n) => ({ keys: ['G', n.key.toUpperCase()], label: `Go to ${n.label}` })),
];

export function useGlobalHotkeys() {
  const nav = useNavigate();
  const pendingG = useRef(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ui.set({ palette: !ui.palette });
        return;
      }
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const k = e.key.toLowerCase();
      if (Date.now() - pendingG.current < 1200) {
        pendingG.current = 0;
        const target = [...NAV, DESIGN_NAV].find((n) => n.key === k);
        if (target) {
          e.preventDefault();
          nav(target.to);
        }
        return;
      }
      if (k === 'g') pendingG.current = Date.now();
      else if (e.key === '?') ui.set({ shortcuts: true });
      else if (k === '/') {
        e.preventDefault();
        ui.set({ palette: true });
      } else if (k === 'n') {
        e.preventDefault();
        ui.openEditor();
      } else if (k === 't') toggleTheme();
      else if (k === 'c') ui.set({ coach: true });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nav]);
}

export function ShortcutsDialog() {
  const open = useUI((s) => s.shortcuts);
  const set = useUI((s) => s.set);
  return (
    <Dialog open={open} onOpenChange={(o) => set({ shortcuts: o })}>
      <DialogContent title="Keyboard shortcuts" description="Fly through Sprig without touching the mouse.">
        <ul className="divide-y divide-border">
          {SHORTCUTS.map((s) => (
            <li key={s.label} className="flex items-center justify-between py-2.5 text-sm">
              <span>{s.label}</span>
              <span className="flex items-center gap-1">
                {s.keys.map((k, i) => (
                  <span key={k} className="flex items-center gap-1">
                    {i > 0 && <span className="text-xs text-fg-subtle">{s.keys[0] === 'G' ? 'then' : '+'}</span>}
                    <Kbd>{k}</Kbd>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
