import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { kit, LOGO } from '../lib/assets';
import { fill, useT } from '../lib/i18n';
import { Link, navigate, query } from '../lib/router';
import { useStore } from '../lib/store';
import { sb } from '../lib/supabase';
import { Button, Card, errText, Field, Input, toast } from '../components/ui';

const safeNext = () => { const n = query('next'); return n && n.startsWith('/') && !n.startsWith('//') ? n : '/'; };
const site = () => window.location.origin;
// An email link that has expired or was already used comes back as `#error_code=…`. Read it once at load,
// before the app moves on, so the sign-in or reset page can say so instead of failing silently.
let linkError = new URLSearchParams(window.location.hash.slice(1)).get('error_code');
if (linkError) history.replaceState(history.state, '', window.location.pathname + window.location.search);
function LinkNotice() {
  const { t } = useT();
  const [show] = useState(() => { const e = linkError; linkError = null; return !!e; });
  return show ? <p role="alert" className="rounded-2xl bg-saffron-l px-4 py-3 text-sm font-medium text-[#8A5A12]">{t.auth.linkExpired}</p> : null;
}

function AuthShell({ title, lead, art = 'onb-welcome', children, foot }: { title: string; lead?: string; art?: string; children: ReactNode; foot?: ReactNode }) {
  const { lang } = useT();
  return (
    <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-[1fr_minmax(0,420px)]">
      <div className="hidden md:block"><img src={kit(art, lang)} alt="" className="mx-auto w-full max-w-sm mix-blend-multiply" /></div>
      <div>
        <img src={LOGO} alt="Wasla" className="mb-6 h-9 w-auto md:hidden" />
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
        {lead && <p className="mt-2 text-muted">{lead}</p>}
        <Card className="mt-6 p-5 sm:p-6">{children}</Card>
        {foot && <div className="mt-5 text-center text-sm text-muted">{foot}</div>}
      </div>
    </div>
  );
}

function ErrorLine({ msg }: { msg: string }) {
  return msg ? <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">{msg}</p> : null;
}

/** Signed-in users who land on an auth page go where they were heading. */
function useLeaveIfSignedIn() {
  const auth = useStore((s) => s.auth);
  useEffect(() => { if (auth === 'in') navigate(safeNext(), { replace: true }); }, [auth]);
}

export function SignIn() {
  const { t } = useT();
  useLeaveIfSignedIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setErr(errText(t, error)); return; }
    toast(t.auth.welcomeBack);
  };
  const next = query('next');
  return (
    <AuthShell title={t.auth.signInTitle} lead={next ? t.auth.gateText : t.auth.signInLead}
      foot={<>{t.auth.noAccount} <Link to={'/signup' + (next ? '?next=' + encodeURIComponent(next) : '')} className="font-semibold text-teal-d underline">{t.auth.signUp}</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <LinkNotice />
        <Field label={t.auth.email}><Input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label={t.auth.password}><Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <ErrorLine msg={err} />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? t.common.loading : t.auth.signIn}</Button>
        <p className="text-center text-sm"><Link to={'/reset?email=' + encodeURIComponent(email)} className="font-semibold text-teal-d hover:underline">{t.auth.forgot}</Link></p>
      </form>
    </AuthShell>
  );
}

export function SignUp() {
  const { t, lang } = useT();
  useLeaveIfSignedIn();
  const [f, setF] = useState({ name: '', program: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const up = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const email = f.email.trim();
    const { data, error } = await sb.auth.signUp({
      email, password: f.password,
      options: { data: { full_name: f.name.trim(), program: f.program.trim(), lang }, emailRedirectTo: `${site()}/profile` },
    });
    setBusy(false);
    if (error) { setErr(errText(t, error)); return; }
    // An existing, confirmed address comes back with no identities: tell the person to sign in.
    if (data.user && data.user.identities && data.user.identities.length === 0) { setErr(t.auth.errors.emailTaken); return; }
    if (data.session) navigate(safeNext(), { replace: true });
    else navigate('/check-email?email=' + encodeURIComponent(email), { replace: true });
  };
  const next = query('next');
  return (
    <AuthShell title={t.auth.signUpTitle} lead={t.auth.signUpLead} art="onb-share"
      foot={<>{t.auth.haveAccount} <Link to={'/signin' + (next ? '?next=' + encodeURIComponent(next) : '')} className="font-semibold text-teal-d underline">{t.auth.signIn}</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t.auth.name}><Input required minLength={2} maxLength={80} autoComplete="name" value={f.name} onChange={(e) => up({ name: e.target.value })} placeholder={t.profile.namePh} /></Field>
        <Field label={t.auth.program}><Input required maxLength={80} value={f.program} onChange={(e) => up({ program: e.target.value })} placeholder={t.profile.programPh} /></Field>
        <Field label={t.auth.email}><Input type="email" required autoComplete="email" inputMode="email" value={f.email} onChange={(e) => up({ email: e.target.value })} /></Field>
        <Field label={t.auth.password} hint={t.auth.passwordHint}><Input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={(e) => up({ password: e.target.value })} /></Field>
        <ErrorLine msg={err} />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? t.common.loading : t.auth.signUp}</Button>
      </form>
    </AuthShell>
  );
}

export function CheckEmail() {
  const { t } = useT();
  useLeaveIfSignedIn();
  const email = query('email') ?? '';
  const [busy, setBusy] = useState(false);
  const resend = async () => {
    setBusy(true);
    const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${site()}/profile` } });
    setBusy(false);
    toast(error ? errText(t, error) : t.auth.resent);
  };
  return (
    <Card className="mx-auto max-w-lg p-6 text-center sm:p-10">
      <img src={kit('sent')} alt="" className="mx-auto size-40 mix-blend-multiply" />
      <h1 className="mt-2 font-display text-3xl font-extrabold">{t.auth.checkTitle}</h1>
      <p className="mt-3 text-lg text-ink/85">{fill(t.auth.checkText, { email })}</p>
      <p className="mt-4 text-sm text-muted">{t.auth.checkSpam}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {email && <Button variant="secondary" onClick={resend} disabled={busy}>{t.auth.resend}</Button>}
        <Button onClick={() => navigate('/signin')}>{t.auth.signIn}</Button>
      </div>
    </Card>
  );
}

export function ResetPassword() {
  const { t } = useT();
  const [email, setEmail] = useState(query('email') ?? '');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${site()}/reset/new` });
    setBusy(false);
    if (error) setErr(errText(t, error)); else setSent(true);
  };
  return (
    <AuthShell title={t.auth.resetTitle} lead={t.auth.resetLead} art="help">
      {sent ? <p className="text-ink/85">{fill(t.auth.resetSent, { email: email.trim() })}</p> : (
        <form onSubmit={submit} className="space-y-4">
          <LinkNotice />
          <Field label={t.auth.email}><Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <ErrorLine msg={err} />
          <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? t.common.loading : t.auth.resetSend}</Button>
        </form>
      )}
    </AuthShell>
  );
}

export function NewPassword() {
  const { t } = useT();
  const auth = useStore((s) => s.auth);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (error) { setErr(errText(t, error)); return; }
    toast(t.auth.passwordSaved);
    navigate('/', { replace: true });
  };
  if (auth === 'out') return <ResetPassword />;
  return (
    <AuthShell title={t.auth.newPasswordTitle} art="help">
      <form onSubmit={submit} className="space-y-4">
        <Field label={t.auth.newPassword} hint={t.auth.passwordHint}><Input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <ErrorLine msg={err} />
        <Button type="submit" size="lg" className="w-full" disabled={busy || auth !== 'in'}>{busy ? t.common.saving : t.common.save}</Button>
      </form>
    </AuthShell>
  );
}

export function authRoutes(p: string) {
  if (p === '/signin') return <SignIn />;
  if (p === '/signup') return <SignUp />;
  if (p === '/check-email') return <CheckEmail />;
  if (p === '/reset') return <ResetPassword />;
  if (p === '/reset/new') return <NewPassword />;
  return null;
}
