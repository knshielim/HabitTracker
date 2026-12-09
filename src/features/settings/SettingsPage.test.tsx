import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { buildExport } from '@/features/data/io';
import { selectActive, useStore } from '@/store/store';
import SettingsPage from './SettingsPage';

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <SettingsPage />
    </MemoryRouter>,
  );

describe('SettingsPage — import', () => {
  beforeEach(() => useStore.getState().resetEverything());

  it('shows a friendly inline error for an invalid file', async () => {
    const user = userEvent.setup();
    renderPage();
    const input = screen.getByLabelText('Choose a Sprig backup file');
    await user.upload(input, new File(['this is not json'], 'bad.json', { type: 'application/json' }));
    expect(await screen.findByText(/isn’t valid JSON/i)).toBeInTheDocument();

    await user.upload(input, new File([JSON.stringify({ hello: 'world' })], 'other.json', { type: 'application/json' }));
    expect(await screen.findByText(/doesn’t look like a Sprig backup/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('previews a valid backup and replaces data only after confirming', async () => {
    const s = useStore.getState();
    s.completeOnboarding({ name: 'Sam', templateIds: ['water', 'read'], demo: false });
    s.updateSettings({ ai: { ...selectActive(useStore.getState()).profile.settings.ai, apiKey: 'secret-key' } });
    const file = JSON.stringify(buildExport(useStore.getState()));
    expect(file).not.toContain('secret-key');

    // Different current data that the import should replace.
    useStore.getState().resetEverything();
    useStore.getState().completeOnboarding({ name: 'Old me', demo: false });

    const user = userEvent.setup();
    renderPage();
    await user.upload(screen.getByLabelText('Choose a Sprig backup file'), new File([file], 'sprig-backup.json', { type: 'application/json' }));

    const dialog = await screen.findByRole('dialog', { name: /import this backup/i });
    const list = within(dialog).getByRole('list', { name: /profiles in this backup/i });
    expect(within(list).getByText('Sam')).toBeInTheDocument();
    expect(within(list).getByText(/2 habits/)).toBeInTheDocument();
    expect(within(dialog).getByText(/replaces all of your current data/i)).toBeInTheDocument();
    expect(selectActive(useStore.getState()).profile.name).toBe('Old me');

    await user.click(within(dialog).getByRole('button', { name: /replace & import/i }));
    const d = selectActive(useStore.getState());
    expect(d.profile.name).toBe('Sam');
    expect(d.habits).toHaveLength(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('requires typing DELETE before clearing everything', async () => {
    useStore.getState().completeOnboarding({ name: 'Sam', templateIds: ['water'], demo: false });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: /clear everything/i }));
    const dialog = await screen.findByRole('dialog', { name: /clear everything/i });
    const confirm = within(dialog).getByRole('button', { name: /delete everything/i });
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByLabelText(/to confirm/i), 'DELETE');
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(selectActive(useStore.getState()).profile.onboarded).toBe(false);
    expect(selectActive(useStore.getState()).habits).toHaveLength(0);
  });
});
