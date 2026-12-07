import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Bell, Palette, ShieldCheck, Download, Upload, Trash2, ClipboardList, Database, Sun, Moon, Monitor, LogOut, CalendarCheck } from 'lucide-react';
import { PageHeader, Card, CardHeader, Button, Input, Select, Field, Toggle, ConfirmDialog, Segmented } from '../components/ui';
import { useStore } from '../lib/store';
import { useToast } from '../components/Toast';
import { CLASS_STANDINGS, COLLEGES } from '../data/options';
import type { ThemePref } from '../lib/types';

export default function Settings() {
  const { state, setProfile, updateSettings, setAssessment, resetAll, loadDemo, importData } = useStore();
  const toast = useToast();
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(state.profile?.name ?? '');
  const [standing, setStanding] = useState(state.profile?.classStanding ?? '');
  const [college, setCollege] = useState(state.profile?.college ?? '');
  const [nameErr, setNameErr] = useState('');
  const [confirm, setConfirm] = useState<'clear' | 'demo' | 'assessment' | null>(null);
  const s = state.settings;
  const n = s.notifications;
  const permission = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setNameErr('Please enter a name or nickname.'); return; }
    setNameErr('');
    setProfile({ name: name.trim(), classStanding: standing, college });
    toast('Profile saved.');
  };

  const toggleNotifications = async (v: boolean) => {
    if (v) {
      if (typeof Notification === 'undefined') { toast('Your browser doesn’t support notifications.', 'error'); return; }
      const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (p !== 'granted') { toast('Permission not granted — you can enable it in your browser settings.', 'info'); return; }
    }
    updateSettings({ notifications: { ...n, enabled: v } });
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calm-frogs-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Your data was exported.');
  };

  const onImport = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    if (importData(text)) toast('Data imported.');
    else toast('That file doesn’t look like a Calm Frogs export.', 'error');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="Settings & privacy" subtitle="You’re in control of your data and how Calm Frogs talks to you." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Profile" icon={<User className="h-4 w-4" />} />
          <form onSubmit={saveProfile} className="space-y-4" noValidate>
            <Field label="Name or nickname" htmlFor="s-name" error={nameErr}><Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} /></Field>
            <Field label="Class standing" htmlFor="s-standing">
              <Select id="s-standing" value={standing} onChange={(e) => setStanding(e.target.value)}>
                <option value="">Prefer not to say</option>
                {CLASS_STANDINGS.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="College / school" htmlFor="s-college">
              <Select id="s-college" value={college} onChange={(e) => setCollege(e.target.value)}>
                <option value="">Prefer not to say</option>
                {COLLEGES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Button type="submit">Save profile</Button>
          </form>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Assessment & personalization" icon={<ClipboardList className="h-4 w-4" />} />
          <p className="text-sm text-slate-600 dark:text-frog-200">
            {state.assessment ? `Last updated ${new Date(state.assessment.completedAt).toLocaleDateString()}.` : 'You haven’t taken the optional assessment.'} Your answers only decide which features and activities we suggest first.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => nav('/onboarding')}>{state.assessment ? 'Update my answers' : 'Take the assessment'}</Button>
            {state.assessment && <Button variant="ghost" onClick={() => setConfirm('assessment')}>Delete answers</Button>}
          </div>
          <div className="mt-4 divide-y divide-frog-100 border-t border-frog-100 dark:divide-frog-800 dark:border-frog-800">
            <Toggle checked={s.personalization} onChange={(v) => updateSettings({ personalization: v })} label="Personalize my dashboard" description="Use assessment answers and activity to tailor suggestions. Off = general suggestions for everyone." />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="D2L & calendars" icon={<CalendarCheck className="h-4 w-4" />} subtitle={state.calendars.length ? `${state.calendars.length} connected · ${state.events.length} synced items` : 'Bring TCU Online deadlines and exams into Calm Frogs.'} />
          <Link to="/app/connect" className="inline-flex h-10 items-center rounded-xl bg-frog-600 px-4 text-sm font-semibold text-white hover:bg-frog-700 focus-ring">{state.calendars.length ? 'Manage calendars' : 'Connect D2L or Google'}</Link>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Notifications" icon={<Bell className="h-4 w-4" />} subtitle="Low-pressure by design. Off by default." />
          <div className="divide-y divide-frog-100 dark:divide-frog-800">
            <Toggle checked={n.enabled && permission === 'granted'} onChange={toggleNotifications} label="Allow browser notifications" description={permission === 'denied' ? 'Blocked in your browser settings.' : permission === 'unsupported' ? 'Not supported in this browser.' : 'Only while Calm Frogs is open in a tab.'} />
            <Toggle checked={n.focusComplete} onChange={(v) => updateSettings({ notifications: { ...n, focusComplete: v } })} label="Focus session finished" description="A gentle ping when a timer ends." />
            <Toggle checked={n.gentleReminders} onChange={(v) => updateSettings({ notifications: { ...n, gentleReminders: v } })} label="Evening check-in nudge" description="At most once a day, after 6pm, only if you haven’t checked in." />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Appearance" icon={<Palette className="h-4 w-4" />} />
          <p className="mb-2 text-sm font-semibold text-frog-900 dark:text-white">Theme</p>
          <Segmented<ThemePref> label="Theme" value={s.theme} onChange={(v) => updateSettings({ theme: v })} options={[
            { value: 'light', label: <><Sun className="h-4 w-4" />Light</> },
            { value: 'dark', label: <><Moon className="h-4 w-4" />Dark</> },
            { value: 'system', label: <><Monitor className="h-4 w-4" />System</> },
          ]} />
          <div className="mt-4 border-t border-frog-100 dark:border-frog-800">
            <Toggle checked={s.reducedMotion} onChange={(v) => updateSettings({ reducedMotion: v })} label="Reduce motion" description="Turn off floating and fading animations." />
          </div>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Privacy" icon={<ShieldCheck className="h-4 w-4" />} />
        <div className="grid gap-4 text-sm text-slate-600 dark:text-frog-200 md:grid-cols-2">
          <ul className="list-disc space-y-1.5 pl-5">
            <li><b>Your data stays on this device.</b> Everything (tasks, journal, check-ins) is saved in this browser’s local storage. There is no account and no server.</li>
            <li><b>Nothing is sent to AI services</b> or third parties. Journal entries are never uploaded or analyzed outside your browser.</li>
            <li><b>No ads, no tracking.</b> External requests happen only for fonts, music players you choose (Spotify, Apple, YouTube or SoundCloud embeds, which follow their own privacy policies), and calendar feeds you connect.</li>
            <li><b>Calendar links</b> (D2L, Google…) are stored only in this browser and passed through this site’s sync service when refreshing; they’re never logged. Manage them in <Link to="/app/connect" className="font-semibold text-frog-600 underline dark:text-frog-300">D2L & Calendar Sync</Link>.</li>
          </ul>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><b>Limitations:</b> data doesn’t sync between devices or browsers, and clearing your browser data erases it. Use Export to keep a backup.</li>
            <li><b>Shared computers:</b> anyone using this browser profile can open Calm Frogs and see your entries. Use a private profile or clear your data when done.</li>
            <li><b>Not medical care.</b> Calm Frogs is a student wellness & organization tool. It doesn’t diagnose or treat any condition. See <Link to="/app/resources" className="font-semibold text-frog-600 underline dark:text-frog-300">Campus resources</Link> for professional support.</li>
          </ul>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Your data" icon={<Database className="h-4 w-4" />} subtitle={`${state.tasks.length} tasks · ${state.journal.length} journal entries · ${state.notes.length} notes · ${state.checkins.length} check-ins · ${state.sessions.length} focus sessions`} />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportData} icon={<Download className="h-4 w-4" />}>Export my data (JSON)</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} icon={<Upload className="h-4 w-4" />}>Import backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} aria-label="Import backup file" />
          <Button variant="ghost" onClick={() => setConfirm('demo')}>Load sample data</Button>
          <Button variant="danger" onClick={() => setConfirm('clear')} icon={<Trash2 className="h-4 w-4" />}>Clear all data</Button>
        </div>
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-frog-300"><LogOut className="h-3.5 w-3.5" />There’s no login to log out of. “Clear all data” fully resets Calm Frogs on this device.</p>
      </Card>

      <ConfirmDialog open={confirm === 'clear'} title="Clear all data?" confirmLabel="Yes, erase everything"
        body={<>This permanently deletes your profile, tasks, journal, notes, check-ins and history from this browser. <b>This can’t be undone.</b> Consider exporting a backup first.</>}
        onCancel={() => setConfirm(null)} onConfirm={() => { resetAll(); setConfirm(null); nav('/'); }} />
      <ConfirmDialog open={confirm === 'demo'} title="Replace with sample data?" confirmLabel="Load sample data"
        body="Your current tasks, journal, notes and check-ins will be replaced with realistic sample data. Your settings are kept. Export first if you want to keep your data."
        onCancel={() => setConfirm(null)} onConfirm={() => { loadDemo(state.profile?.name || 'Alex'); setConfirm(null); toast('Sample data loaded.'); nav('/app'); }} />
      <ConfirmDialog open={confirm === 'assessment'} title="Delete assessment answers?" confirmLabel="Delete answers"
        body="Your dashboard will switch to general suggestions. You can retake the assessment any time."
        onCancel={() => setConfirm(null)} onConfirm={() => { setAssessment(null); setConfirm(null); toast('Assessment answers deleted.', 'info'); }} />
    </div>
  );
}
