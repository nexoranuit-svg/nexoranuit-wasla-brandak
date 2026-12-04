import { kit } from '../lib/assets';
import { useT } from '../lib/i18n';
import { ButtonLink, Card, EmptyState, PageHeader } from '../components/ui';

export function HelpPage() {
  const { t, lang } = useT();
  return (
    <>
      <div className="mb-8 grid items-center gap-6 md:grid-cols-[1.4fr_1fr]">
        <PageHeader title={t.help.title} lead={t.help.lead} />
        <img src={kit('help', lang)} alt="" className="mx-auto w-56 mix-blend-multiply md:w-64" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          {t.help.faq.map(([q, a], i) => (
            <details key={q} open={i === 0} className="group rounded-2xl bg-paper ring-1 ring-line open:ring-teal">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold [&::-webkit-details-marker]:hidden">
                {q}<span className="text-xl text-teal transition group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="px-5 pb-5 text-ink/80">{a}</p>
            </details>
          ))}
        </div>
        <aside className="space-y-4">
          <Card className="p-5">
            <img src={kit('faq')} alt="" className="mx-auto mb-2 w-40 mix-blend-multiply" />
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink size="sm" to="/events">{t.home.ctaEvents}</ButtonLink>
              <ButtonLink size="sm" variant="secondary" to="/people">{t.messages.findPeople}</ButtonLink>
              <ButtonLink size="sm" variant="ghost" to="/demo">{t.demo.cta} →</ButtonLink>
            </div>
          </Card>
          <div className="flex items-center gap-4 rounded-3xl bg-saffron-l p-5">
            <img src={kit('tip', lang)} alt="" className="size-20 shrink-0 mix-blend-multiply" />
            <p className="text-sm font-medium">{t.help.tip}</p>
          </div>
          <Card className="p-5"><h2 className="font-display text-lg font-bold">{t.help.contact}</h2><p className="mt-1 text-sm text-muted">{t.help.contactText}</p></Card>
        </aside>
      </div>
    </>
  );
}

export function NotFound({ title, text }: { title?: string; text?: string }) {
  const { t } = useT();
  return (
    <EmptyState img={kit('err-404')} title={title ?? t.notFound.title} text={text ?? t.notFound.text}>
      <ButtonLink to="/">{t.notFound.home}</ButtonLink>
    </EmptyState>
  );
}
