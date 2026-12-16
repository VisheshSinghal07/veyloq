type Props = { id?: string; eyebrow: string; title: string; children: React.ReactNode };

export function Section({ id, eyebrow, title, children }: Props) {
  return (
    <section id={id} className="shell scroll-mt-8 py-16 md:py-24">
      <div data-reveal>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 max-w-2xl text-4xl md:text-5xl">{title}</h2>
      </div>
      <div className="mt-10">{children}</div>
    </section>
  );
}
