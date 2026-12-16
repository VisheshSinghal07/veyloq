-- Button style, page background and amount of movement. The defaults keep every existing page as it is.
alter table public.site_themes
  add column buttons text not null default 'solid' check (buttons in ('solid', 'outline', 'glow')),
  add column backdrop text not null default 'glow' check (backdrop in ('glow', 'plain', 'grid')),
  add column motion text not null default 'subtle' check (motion in ('none', 'subtle', 'lively'));
