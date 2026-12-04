import { useState } from 'react';
import { kit } from '../lib/assets';
import { useT } from '../lib/i18n';
import { navigate } from '../lib/router';
import { setOnboarded, useStore } from '../lib/store';
import { Button, cx } from '../components/ui';

const ART = ['onb-welcome', 'onb-explore', 'onb-share', 'onb-notify'];

export function Welcome() {
  const { t, lang } = useT();
  const auth = useStore((s) => s.auth);
  const [i, setI] = useState(0);
  // skipping returns to the home page; finishing the slides invites a signed-out visitor to create an account
  const done = (finished: boolean) => { setOnboarded(); navigate(auth === 'in' || !finished ? '/' : '/signup', { replace: true }); };
  const [title, text] = t.welcome.slides[i];
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center text-center">
      <div className="flex w-full justify-end"><Button variant="ghost" size="sm" onClick={() => done(false)}>{t.welcome.skip}</Button></div>
      <div key={i} className="animate-rise">
        <img src={kit(ART[i], lang)} alt="" className="mx-auto w-full max-w-sm mix-blend-multiply" />
        <h1 className="mt-2 font-display text-3xl font-extrabold">{title}</h1>
        <p className="mx-auto mt-3 max-w-sm text-lg text-muted">{text}</p>
      </div>
      <div className="mt-6 flex gap-2" aria-hidden>{ART.map((_, k) => <span key={k} className={cx('h-2 rounded-full transition-all', k === i ? 'w-8 bg-teal' : 'w-2 bg-ink/20')} />)}</div>
      <p className="sr-only" aria-live="polite">{i + 1} / {ART.length}</p>
      <Button size="lg" className="mt-8 w-full max-w-xs" onClick={() => (i < ART.length - 1 ? setI(i + 1) : done(true))}>{i < ART.length - 1 ? t.welcome.next : t.welcome.start}</Button>
    </div>
  );
}
