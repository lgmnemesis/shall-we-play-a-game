create table if not exists simulations (
  id              serial primary key,
  user_id         text not null,
  game            text not null,
  outcome         text not null,
  usa_casualties  real not null default 0,
  ussr_casualties real not null default 0,
  launched        boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists simulations_user_id_idx on simulations (user_id);
