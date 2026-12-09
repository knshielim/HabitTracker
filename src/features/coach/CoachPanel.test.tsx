import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import CoachPanel from './CoachPanel';
import { RichText } from './RichText';

function renderPanel() {
  return render(
    <MemoryRouter>
      <CoachPanel />
    </MemoryRouter>,
  );
}

describe('CoachPanel', () => {
  beforeEach(() => {
    act(() => {
      useStore.getState().resetEverything();
      useStore.getState().loadDemo('Test');
      useUI.getState().set({ coach: true });
    });
  });

  it('greets, answers a typed question offline and offers follow-ups', async () => {
    const user = userEvent.setup();
    renderPanel();
    expect(screen.getByRole('dialog', { name: 'Ask your coach' })).toBeInTheDocument();
    expect(screen.getByText(/Runs privately on your device/)).toBeInTheDocument();
    const log = screen.getByRole('log');
    expect(within(log).getByText(/I'm your Sprig coach/)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Ask your coach a question'), "What's my best habit?{Enter}");
    expect(within(log).getByText("What's my best habit?")).toBeInTheDocument();
    expect(await within(log).findByText(/most consistent habit/)).toBeInTheDocument();
    // The bold habit name is rendered as <strong>, not raw markdown.
    expect(log.querySelector('strong')).not.toBeNull();
    expect(log.textContent).not.toContain('**');
    expect(screen.getByRole('group', { name: 'Suggested questions' })).toBeInTheDocument();
  });

  it('sends a suggested chip question', async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole('button', { name: 'How did I do last week?' }));
    expect(await within(screen.getByRole('log')).findByText(/Last week/)).toBeInTheDocument();
  });

  it('falls back to the offline coach when the AI provider fails', async () => {
    act(() => useStore.getState().updateSettings({ ai: { enabled: true, provider: 'gemini', apiKey: 'k', model: 'gemini-2.5-flash', shareNotes: false } }));
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ error: { message: 'bad key' } }), { status: 400 }));
    const user = userEvent.setup();
    renderPanel();
    expect(screen.getByText(/Enhanced with Google Gemini/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Ask your coach a question'), "What's my best habit?{Enter}");
    expect(await within(screen.getByRole('log')).findByText(/most consistent habit/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
    fetchMock.mockRestore();
  });

  it('labels successful AI replies', async () => {
    act(() => useStore.getState().updateSettings({ ai: { enabled: true, provider: 'gemini', apiKey: 'k', model: 'gemini-2.5-flash', shareNotes: false } }));
    const body = { candidates: [{ content: { parts: [{ text: 'You are **doing great**.' }] } }] };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
    const user = userEvent.setup();
    renderPanel();
    await user.type(screen.getByLabelText('Ask your coach a question'), 'How am I doing?{Enter}');
    expect(await screen.findByText('doing great')).toBeInTheDocument();
    expect(screen.getByText('✨ Gemini')).toBeInTheDocument();
    fetchMock.mockRestore();
  });
});

describe('RichText', () => {
  it('renders bold and line breaks without HTML injection', () => {
    const { container } = render(<RichText text={'Hello **world**\n<img src=x onerror=alert(1)>'} />);
    expect(container.querySelector('strong')?.textContent).toBe('world');
    expect(container.querySelectorAll('br')).toHaveLength(1);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});
