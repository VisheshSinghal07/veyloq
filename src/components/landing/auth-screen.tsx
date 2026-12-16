import { Frame } from "./frame";

/** Big headline on one side, the form on the other. */
export function AuthScreen({ words, note, children }: { words: [string, string, string]; note: string; children: React.ReactNode }) {
  return (
    <Frame>
      <main className="lp-wrap lp-auth">
        <div>
          <h1 className="lp-title">
            {words.map((word) => <span key={word}>{word}</span>)}
          </h1>
          <p className="mt-6 max-w-md leading-relaxed text-[#a2a6af]">{note}</p>
        </div>
        <div className="lp-card mt-14 lg:mt-0">{children}</div>
      </main>
    </Frame>
  );
}
