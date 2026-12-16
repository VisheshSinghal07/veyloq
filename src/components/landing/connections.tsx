// The pinned scene: one diamond in the middle, companies fanning out from it as the page scrolls.
const nodes = [
  { name: "Real estate", x: 0, y: -37 },
  { name: "Logistics", x: 33, y: -11 },
  { name: "Foods", x: 24, y: 33 },
  { name: "Technology", x: -24, y: 33 },
  { name: "Hospitality", x: -33, y: -11 },
];

const beats = [
  ["One identity.", "It starts with you: your name, your story and one address."],
  ["Every company.", "Each business joins with its own logo, colours and catalogue."],
  ["One link.", "Share the whole group, or hand a client just the company they need."],
];

export function Connections() {
  return (
    <section className="lp-connect" data-scene="pin" aria-label="One identity, many companies">
      <div className="lp-pin">
        <div className="lp-wrap lp-connect-in">
          <ol className="lp-beats">
            {beats.map(([title, text], i) => (
              <li key={title} style={{ "--from": i / 3, "--to": i === 2 ? 2 : (i + 1) / 3 } as React.CSSProperties}>
                <span className="lp-kicker">0{i + 1}</span>
                <h2>{title}</h2>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <div className="lp-stage" aria-hidden>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              {nodes.map((n, i) => (
                <line key={n.name} x1="50" y1="50" x2={50 + n.x} y2={50 + n.y} pathLength={1} style={{ "--i": i } as React.CSSProperties} />
              ))}
            </svg>
            <span className="lp-core"><i /></span>
            {nodes.map((n, i) => (
              <span key={n.name} className="lp-node" style={{ "--i": i, "--x": `${n.x}%`, "--y": `${n.y}%` } as React.CSSProperties}>
                <small>0{i + 1}</small>
                {n.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
