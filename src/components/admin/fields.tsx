type Common = { label: string; name: string; hint?: string; wide?: boolean };

export function Field({ label, hint, wide, ...input }: Common & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`field ${wide ? "md:col-span-2" : ""}`}>
      {label}
      <input className="input" {...input} />
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

export function Area({ label, hint, wide = true, ...input }: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={`field ${wide ? "md:col-span-2" : ""}`}>
      {label}
      <textarea className="input" {...input} />
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

export function Block({ title, tab, children }: { title: string; tab?: string; children: React.ReactNode }) {
  return (
    <fieldset data-tab={tab} className="panel grid gap-5 p-5 md:grid-cols-2 md:p-7">
      <legend className="sr-only">{title}</legend>
      <h2 className="block-title md:col-span-2">{title}</h2>
      {children}
    </fieldset>
  );
}
