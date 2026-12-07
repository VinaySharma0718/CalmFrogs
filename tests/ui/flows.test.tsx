import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { addDays, todayISO } from '../../src/lib/date';
import { demoStudent, flush, freshStudent, renderApp, seed, stored } from '../helpers';

describe('onboarding', () => {
  it('sends new visitors to onboarding and greets them by name', async () => {
    const { user } = renderApp('/app');
    const name = await screen.findByLabelText(/first name or nickname/i);
    await user.type(name, 'Jordan');
    await user.click(screen.getByRole('button', { name: /skip, go to dashboard/i }));
    expect(await screen.findByText('Jordan', { selector: 'span' }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/good (morning|afternoon|evening)|still up/i);
    await flush();
    expect(stored().profile?.onboarded).toBe(true);
  });
});

describe('dashboard', () => {
  it('shows every section of the design', async () => {
    seed(demoStudent());
    renderApp('/app');
    for (const h of ['Your Stress Today', 'Today’s Recommendation', 'Weekly Progress', 'Focus Timer', 'Quick Access', 'Upcoming Assignments']) {
      expect(await screen.findByRole('heading', { name: h })).toBeInTheDocument();
    }
    expect(screen.getByText(/stress is energy you can use/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /try it now/i })).toBeInTheDocument();
    const quick = screen.getByRole('heading', { name: 'Quick Access' }).closest('section')!;
    expect(within(quick).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/app/journal', '/app/mood', '/app/relief', '/app/resources', '/app/learn', '/app/journal?tab=notes',
    ]);
  });

  it('logs a mood with one tap and can undo it', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app');
    await user.click(await screen.findByRole('button', { name: /^stressed/i }));
    await flush();
    expect(stored().checkins[0]).toMatchObject({ mood: 'low', stress: 4, date: todayISO() });
    expect(screen.getByRole('button', { name: /^stressed/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/heavy day/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await flush();
    expect(stored().checkins).toHaveLength(0);
  });

  it('lists D2L deadlines next to tasks and can turn one into a task', async () => {
    seed(demoStudent());
    const { user } = renderApp('/app');
    const list = (await screen.findByRole('heading', { name: 'Upcoming Assignments' })).closest('section')!;
    expect(within(list).getAllByText('D2L').length).toBeGreaterThan(0);
    const add = within(list).getByRole('button', { name: /add quiz 6: cell respiration to my tasks/i });
    await user.click(add);
    await flush();
    const task = stored().tasks.find((t) => t.title === 'Quiz 6: Cell Respiration')!;
    expect(task).toMatchObject({ externalId: 'sample-d2l:bio-quiz', priority: 'high' });
  });

  it('completes a task from the dashboard checkbox', async () => {
    seed(demoStudent());
    const { user } = renderApp('/app');
    const first = stored().tasks.filter((t) => !t.completed).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
    await user.click(await screen.findByRole('button', { name: `Mark ${first.title} complete` }));
    await flush();
    expect(stored().tasks.find((t) => t.id === first.id)!.completed).toBe(true);
  });

  it('starts, pauses and resets the focus timer', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app');
    await user.click(await screen.findByRole('button', { name: '15 min' }));
    await user.click(screen.getByRole('button', { name: /start focus/i }));
    expect(await screen.findByText('Focusing')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /focus timer 1[45]:\d\d remaining/i }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /pause/i }));
    expect(screen.getByText('Paused')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reset timer/i }));
    expect(await screen.findByText('Ready')).toBeInTheDocument();
  });
});

describe('header actions', () => {
  it('bell lists overdue work and upcoming exams, then marks them read', async () => {
    seed(demoStudent());
    const { user } = renderApp('/app/tasks');
    const bell = (await screen.findAllByRole('button', { name: /notifications, \d+ new/i }))[0];
    await user.click(bell);
    const panel = screen.getByRole('region', { name: 'Notifications' });
    expect(within(panel).getByText('Statistics problem set 6')).toBeInTheDocument();
    expect(within(panel).getByText('Midterm Exam 2')).toBeInTheDocument();
    await flush();
    expect(stored().seenAlerts.length).toBeGreaterThan(0);
    expect(screen.queryAllByRole('button', { name: /new$/i })).toHaveLength(0);
  });

  it('switches the theme from the account menu', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app/tasks');
    await user.click((await screen.findAllByRole('button', { name: 'Account menu' }))[0]);
    await user.click(screen.getByRole('menuitemradio', { name: /dark/i }));
    expect(document.documentElement).toHaveClass('dark');
    await flush();
    expect(stored().settings.theme).toBe('dark');
  });
});

describe('background music', () => {
  it('rejects non-music links and plays a pasted YouTube link in a privacy-friendly player', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app');
    await user.click((await screen.findAllByRole('button', { name: 'Play background music' }))[0]);
    const input = screen.getByLabelText(/paste a link/i);
    await user.type(input, 'just some text');
    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByText(/paste a share link/i)).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'https://youtu.be/lTRiuFIWV54');
    await user.click(screen.getByRole('button', { name: 'Play' }));
    const frame = await screen.findByTitle(/youtube player/i);
    expect(frame.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/lTRiuFIWV54?autoplay=1&rel=0');
    await flush();
    expect(stored().music.current?.kind).toBe('youtube');
    expect(stored().music.saved).toHaveLength(1);
  });

  it('keeps the player mounted when minimized and while changing pages', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app');
    await user.click((await screen.findAllByRole('button', { name: 'Play background music' }))[0]);
    await user.click(screen.getByRole('button', { name: /deep focus/i }));
    expect(await screen.findByTitle(/spotify player/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Minimize player' }));
    await user.click(screen.getAllByRole('link', { name: 'Journal' })[0]);
    await screen.findByRole('heading', { name: /journal/i });
    expect(screen.getByTitle(/spotify player/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /stop music and close/i }));
    expect(screen.queryByTitle(/spotify player/i)).not.toBeInTheDocument();
  });
});

describe('tasks', () => {
  it('adds an assignment with a template and auto-planned steps, then deletes it', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app/tasks?new=1');
    await user.type(await screen.findByLabelText(/assignment name/i), 'Biology lab report');
    await user.type(screen.getByLabelText('Course'), 'BIOL 10503');
    await user.selectOptions(screen.getByLabelText('Priority'), 'high');
    const due = addDays(todayISO(), 7);
    const dueInput = screen.getByLabelText(/due date/i);
    await user.clear(dueInput);
    await user.type(dueInput, due);
    await user.selectOptions(screen.getByRole('combobox', { name: /template/i }), 'paper');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add assignment' }));
    await flush();
    const [task] = stored().tasks;
    expect(task).toMatchObject({ title: 'Biology lab report', course: 'BIOL 10503', priority: 'high', dueDate: due });
    expect(task.subtasks.length).toBeGreaterThanOrEqual(5);
    expect(task.subtasks.every((s) => s.plannedDate && s.plannedDate <= due)).toBe(true);
    expect(await screen.findByText('Biology lab report')).toBeInTheDocument();

    await user.click(screen.getByText('Biology lab report'));
    const dlg = await screen.findByRole('dialog');
    const g = within(dlg).getByRole('link', { name: /add to google calendar/i });
    expect(new URL(g.getAttribute('href')!).searchParams.get('text')).toBe('Biology lab report (BIOL 10503)');
    await user.click(within(dlg).getByRole('button', { name: 'Delete' }));
    await user.click(within(await screen.findByRole('dialog', { name: /delete assignment/i })).getByRole('button', { name: 'Delete' }));
    await flush();
    expect(stored().tasks).toHaveLength(0);
  });

  it('shows D2L items not yet in tasks and adds one as a task', async () => {
    seed(demoStudent());
    const { user } = renderApp('/app/tasks');
    const box = (await screen.findByRole('heading', { name: /from d2l & your calendars/i })).closest('div.mb-6, section, div')!.parentElement!;
    const row = within(box).getByText('Midterm Exam 2').closest('li')!;
    await user.click(within(row).getByRole('button', { name: /add task/i }));
    await flush();
    const t = stored().tasks.find((x) => x.externalId === 'sample-d2l:chem-mid')!;
    expect(t).toBeTruthy();
    expect(screen.queryByText('Midterm Exam 2', { selector: 'li p' })).not.toBeInTheDocument();
  });
});

describe('journal & notes', () => {
  it('saves a private journal entry with a mood', async () => {
    seed(freshStudent());
    const { user } = renderApp('/app/journal?new=1');
    await user.type(await screen.findByLabelText('Journal entry'), 'Step one is done.');
    await user.click(screen.getByRole('radio', { name: 'Good' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await flush();
    expect(stored().journal[0]).toMatchObject({ body: 'Step one is done.', mood: 'good' });
  });

  it('opens straight to notes from the Quick Access tile link', async () => {
    seed(freshStudent());
    renderApp('/app/journal?tab=notes');
    expect(await screen.findByRole('tab', { name: /notes/i })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('every page renders', () => {
  it.each([
    ['/app/focus', /focus/i],
    ['/app/learn', /walk through the stress-enhancing mindset/i],
    ['/app/mood', /mood/i],
    ['/app/relief', /take a breath/i],
    ['/app/resources', /campus/i],
    ['/app/habits', /habit/i],
    ['/app/settings', /settings/i],
    ['/app/connect', /d2l & calendar sync/i],
  ])('%s', async (path, heading) => {
    seed(demoStudent());
    renderApp(path);
    expect((await screen.findAllByRole('heading', { name: heading })).length).toBeGreaterThan(0);
  });

  it('shows a friendly 404', async () => {
    renderApp('/nope');
    expect(await screen.findByRole('heading', { name: /this lily pad is empty/i })).toBeInTheDocument();
  });
});

describe('resources', () => {
  it('only links to official TCU sites and has no AI chat', async () => {
    seed(freshStudent());
    renderApp('/app/resources');
    await screen.findAllByRole('heading', { name: /campus/i });
    const main = screen.getByRole('main');
    const external = within(main).getAllByRole('link').map((a) => a.getAttribute('href') ?? '').filter((h) => h.startsWith('http'));
    expect(external.length).toBeGreaterThan(5);
    for (const h of external) expect(new URL(h).hostname.endsWith('tcu.edu')).toBe(true);
    expect(within(main).getAllByRole('link').some((a) => a.getAttribute('href') === 'tel:8172577233')).toBe(true);
    expect(main.textContent).not.toMatch(/chatbot|ask (the )?ai/i);
  });
});

describe('waits for persisted writes', () => {
  it('keeps data across a remount (refresh)', async () => {
    seed(freshStudent());
    const first = renderApp('/app');
    await first.user.click(await screen.findByRole('button', { name: /^great/i }));
    await flush();
    first.unmount();
    renderApp('/app');
    await waitFor(() => expect(screen.getByRole('button', { name: /^great/i })).toHaveAttribute('aria-pressed', 'true'));
  });
});
