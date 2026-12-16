"use client";

import { useState } from "react";
import { AdminForm } from "@/components/admin/form";
import { saveTheme } from "@/lib/admin/actions";
import { BACKDROPS, BUTTONS, CORNERS, DEFAULT_THEME, FONTS, MOTION, PRESETS, themeVars, type Theme } from "@/lib/theme";

const LOOKS = [
  { name: "buttons", title: "Main button", options: BUTTONS },
  { name: "backdrop", title: "Page background", options: BACKDROPS },
  { name: "motion", title: "Animation", options: MOTION },
] as const;

export function ThemeForm({ saved, name }: { saved: Theme; name: string }) {
  const [theme, setTheme] = useState(saved);
  const set = (change: Partial<Theme>) => setTheme((t) => ({ ...t, ...change }));

  return (
    <div className="customize">
      <AdminForm action={saveTheme} submit="Save look" sticky>
        <fieldset className="panel grid gap-4 p-5 md:p-6">
          <legend className="sr-only">Colours</legend>
          <h2 className="block-title">Colours</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRESETS.map((p) => (
              <button key={p.name} type="button" className="swatch" aria-pressed={theme.background === p.background && theme.accent === p.accent}
                onClick={() => set({ background: p.background, accent: p.accent })}>
                <span style={{ background: p.background }}><i style={{ background: p.accent }} /></span>
                {p.name}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <label className="field">Background<input className="input" type="color" name="background" value={theme.background} onChange={(e) => set({ background: e.target.value })} /></label>
            <label className="field">Accent<input className="input" type="color" name="accent" value={theme.accent} onChange={(e) => set({ accent: e.target.value })} /></label>
          </div>
          <p className="hint text-xs">Text colours adjust by themselves so your page stays readable.</p>
        </fieldset>

        <fieldset className="panel grid gap-4 p-5 md:p-6">
          <legend className="sr-only">Font</legend>
          <h2 className="block-title">Font</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(FONTS).map(([id, font]) => (
              <label key={id} className="choice">
                <input type="radio" name="font" value={id} checked={theme.font === id} onChange={() => set({ font: id as Theme["font"] })} />
                <span style={{ fontFamily: font.display, fontWeight: font.weight }} className="text-2xl">Aa</span>
                {font.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="panel grid gap-4 p-5 md:p-6">
          <legend className="sr-only">Shape and motion</legend>
          <h2 className="block-title">Shape and motion</h2>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(CORNERS).map(([id, corner]) => (
              <label key={id} className="choice">
                <input type="radio" name="corners" value={id} checked={theme.corners === id} onChange={() => set({ corners: id as Theme["corners"] })} />
                <span className="corner" style={{ borderRadius: corner.panel }} />
                {corner.label}
              </label>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" name="intro" checked={theme.intro} onChange={(e) => set({ intro: e.target.checked })} className="size-5 accent-gold" />
            Show the opening animation on my profile
          </label>
        </fieldset>

        <fieldset className="panel grid gap-4 p-5 md:p-6">
          <legend className="sr-only">Look and motion</legend>
          <h2 className="block-title">Look and motion</h2>
          {LOOKS.map(({ name: key, title, options }) => (
            <div key={key} className="field" role="radiogroup" aria-label={title}>
              {title}
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(options).map(([id, option]) => (
                  <label key={id} className="choice">
                    <input type="radio" name={key} value={id} checked={theme[key] === id} onChange={() => set({ [key]: id })} />
                    {option.label}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <p className="hint text-xs">Visitors who ask their device for less motion never see animations.</p>
        </fieldset>
      </AdminForm>

      <aside className="customize-preview">
        <p className="eyebrow">What visitors will see</p>
        {/* Fixed rules from lib/theme, limited to the sample. */}
        <style>{`.mini .btn-primary{${BUTTONS[theme.buttons].css}}.mini.mini{${BACKDROPS[theme.backdrop].css}}`}</style>
        <div className="mini" style={themeVars(theme) as React.CSSProperties} aria-hidden>
          <p className="eyebrow">Founder</p>
          <h3>{name}</h3>
          <p className="text-sm text-silver">One link for every company you run.</p>
          <div className="flex flex-wrap gap-2">
            <span className="btn btn-primary">Explore</span>
            <span className="btn">Save contact</span>
          </div>
          <div className="card p-4">
            <p className="eyebrow">Industry</p>
            <h3 className="!text-xl">Your company</h3>
            <p className="mt-1 text-xs text-silver">A short line about what it does.</p>
          </div>
        </div>
        <button type="button" className="btn" onClick={() => setTheme(DEFAULT_THEME)}>Back to black &amp; gold</button>
        <p className="text-xs text-silver">Nothing changes for visitors until you press Save look.</p>
      </aside>
    </div>
  );
}
