-- Skema awal Nest: empat tabel, aturan data, dan akses per pengguna.
-- Diuji oleh supabase/schema.test.ts.

-- Nominal disimpan dalam rupiah penuh. Batas atasnya angka terbesar yang masih tepat di JavaScript.
create domain public.rupiah as bigint
  check (value between -9007199254740991 and 9007199254740991);

create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  payday smallint not null check (payday between 1 and 31),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  opening_balance public.rupiah not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Dipakai transaksi untuk memastikan akunnya milik pengguna yang sama.
  unique (id, user_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  type text not null check (type in ('expense', 'income')),
  monthly_limit public.rupiah check (monthly_limit > 0),
  is_fixed boolean not null default false,
  keywords text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Batas belanja dan tagihan tetap hanya berlaku untuk pengeluaran.
  check (type = 'expense' or (monthly_limit is null and not is_fixed)),
  unique (id, user_id, type)
);

create table public.transactions (
  -- Dibuat di perangkat saat formulir dibuka, jadi klik dua kali atau kirim ulang tetap satu transaksi.
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('expense', 'income', 'transfer')),
  amount public.rupiah not null check (amount > 0),
  -- Tanggal kalender di perangkat pengguna, bukan waktu server.
  date date not null,
  note text not null default '' check (char_length(note) <= 200),
  account_id uuid not null,
  to_account_id uuid,
  category_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((type = 'transfer') = (to_account_id is not null)),
  check (to_account_id <> account_id),
  check (type <> 'transfer' or category_id is null),
  -- Akun yang masih dipakai tidak bisa dihapus.
  foreign key (account_id, user_id) references public.accounts (id, user_id),
  foreign key (to_account_id, user_id) references public.accounts (id, user_id),
  -- Kategori yang dihapus membuat transaksinya jadi tanpa kategori. Jenisnya harus sama.
  foreign key (category_id, user_id, type) references public.categories (id, user_id, type)
    on delete set null (category_id)
);

create index on public.accounts (user_id);
create index on public.categories (user_id);
create index on public.transactions (user_id, date desc);
create index on public.transactions (account_id);
create index on public.transactions (to_account_id);
create index on public.transactions (category_id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Akses: pengguna hanya bisa membaca dan mengubah barisnya sendiri. Yang belum masuk tidak bisa apa-apa.
do $$
declare
  name text;
begin
  foreach name in array array['settings', 'accounts', 'categories', 'transactions'] loop
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute function public.set_updated_at()', name);
    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on public.%I from anon, authenticated', name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', name);
    execute format('create policy "Hanya pemiliknya" on public.%I for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', name);
  end loop;
end;
$$;

-- Mengisi data pertama kali sekaligus, supaya tidak ada pengguna yang datanya baru setengah jadi.
-- Bentuk accounts, categories, dan transactions sama dengan kolom tabelnya.
create function public.start_using_nest(payday smallint, accounts jsonb, categories jsonb, transactions jsonb)
returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.settings (payday) values (start_using_nest.payday);
  -- Selisih satu mikrodetik per baris menjaga urutannya sesuai isian pengguna.
  insert into public.accounts (id, name, opening_balance, created_at)
    select id, name, opening_balance, now() + position * interval '1 microsecond'
    from rows from (
      jsonb_to_recordset(start_using_nest.accounts) as (id uuid, name text, opening_balance bigint)
    ) with ordinality as row (id, name, opening_balance, position);
  insert into public.categories (id, name, type, monthly_limit, is_fixed, keywords, created_at)
    select id, name, type, monthly_limit, is_fixed, keywords, now() + position * interval '1 microsecond'
    from rows from (
      jsonb_to_recordset(start_using_nest.categories)
        as (id uuid, name text, type text, monthly_limit bigint, is_fixed boolean, keywords text[])
    ) with ordinality as row (id, name, type, monthly_limit, is_fixed, keywords, position);
  insert into public.transactions (id, type, amount, date, note, account_id, to_account_id, category_id, created_at)
    select id, type, amount, date, note, account_id, to_account_id, category_id, created_at
    from jsonb_to_recordset(start_using_nest.transactions)
      as row (id uuid, type text, amount bigint, date date, note text, account_id uuid, to_account_id uuid,
        category_id uuid, created_at timestamptz);
end;
$$;

-- Menghapus semua data milik pengguna yang memanggilnya.
create function public.delete_my_data() returns void
language sql set search_path = '' as $$
  delete from public.transactions where user_id = (select auth.uid());
  delete from public.accounts where user_id = (select auth.uid());
  delete from public.categories where user_id = (select auth.uid());
  delete from public.settings where user_id = (select auth.uid());
$$;

revoke execute on function public.start_using_nest, public.delete_my_data, public.set_updated_at from public, anon;
grant execute on function public.start_using_nest, public.delete_my_data to authenticated;
