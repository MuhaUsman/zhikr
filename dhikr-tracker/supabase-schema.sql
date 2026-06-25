-- ============================================
-- DROOD & AYTA-E-KARIMA TRACKER - Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- USERS TABLE
-- ============================================
create table if not exists users (
  id uuid primary key default uuid_generate_v4(),
  username text unique not null,
  pin_hash text not null,
  is_admin boolean default false,
  created_at timestamptz default now()
);

-- ============================================
-- ENTRIES TABLE (individual recitation logs)
-- ============================================
create table if not exists entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade,
  username text not null,
  drood_count integer default 0 check (drood_count >= 0),
  ayta_count integer default 0 check (ayta_count >= 0),
  note text,
  created_at timestamptz default now()
);

-- ============================================
-- GLOBAL TOTALS TABLE (single row for totals)
-- ============================================
create table if not exists global_totals (
  id integer primary key default 1,
  drood_total bigint default 0,
  ayta_total bigint default 0,
  drood_cycle integer default 1,
  last_drood_reset timestamptz,
  last_ayta_reset timestamptz,
  updated_at timestamptz default now(),
  constraint single_row check (id = 1)
);

-- Insert the single global totals row
insert into global_totals (id, drood_total, ayta_total, drood_cycle)
values (1, 0, 0, 1)
on conflict (id) do nothing;

-- ============================================
-- RESET LOG TABLE (tracks when resets happen)
-- ============================================
create table if not exists reset_log (
  id uuid primary key default uuid_generate_v4(),
  type text not null check (type in ('drood', 'ayta')),
  reset_by text not null,
  drood_total_at_reset bigint,
  ayta_total_at_reset bigint,
  reason text,
  created_at timestamptz default now()
);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
alter table users enable row level security;
alter table entries enable row level security;
alter table global_totals enable row level security;
alter table reset_log enable row level security;

-- Allow all reads for authenticated-ish access (we handle auth manually with PIN)
create policy "Allow all reads on users" on users for select using (true);
create policy "Allow insert on users" on users for insert with check (true);

create policy "Allow all reads on entries" on entries for select using (true);
create policy "Allow insert on entries" on entries for insert with check (true);

create policy "Allow all reads on global_totals" on global_totals for select using (true);
create policy "Allow update on global_totals" on global_totals for update using (true);

create policy "Allow all reads on reset_log" on reset_log for select using (true);
create policy "Allow insert on reset_log" on reset_log for insert with check (true);

-- ============================================
-- FUNCTION: Add entry and update global totals atomically
-- ============================================
create or replace function add_entry(
  p_user_id uuid,
  p_username text,
  p_drood integer,
  p_ayta integer,
  p_note text default null
)
returns json
language plpgsql
as $$
declare
  v_entry entries;
  v_totals global_totals;
  v_new_drood bigint;
  v_cycle_complete boolean := false;
begin
  -- Insert entry
  insert into entries (user_id, username, drood_count, ayta_count, note)
  values (p_user_id, p_username, p_drood, p_ayta, p_note)
  returning * into v_entry;

  -- Update global totals
  update global_totals
  set
    drood_total = drood_total + p_drood,
    ayta_total = ayta_total + p_ayta,
    updated_at = now()
  where id = 1
  returning * into v_totals;

  -- Check if drood crossed 125000
  if v_totals.drood_total >= 125000 then
    v_cycle_complete := true;
  end if;

  return json_build_object(
    'entry', row_to_json(v_entry),
    'totals', row_to_json(v_totals),
    'cycle_complete', v_cycle_complete
  );
end;
$$;

-- ============================================
-- FUNCTION: Reset Drood (admin only, verified in app)
-- ============================================
create or replace function reset_drood(
  p_admin_username text,
  p_reason text default null
)
returns json
language plpgsql
as $$
declare
  v_totals global_totals;
begin
  -- Log the reset
  insert into reset_log (type, reset_by, drood_total_at_reset, ayta_total_at_reset, reason)
  select 'drood', p_admin_username, drood_total, ayta_total, p_reason
  from global_totals where id = 1;

  -- Reset drood total, increment cycle
  update global_totals
  set
    drood_total = 0,
    drood_cycle = drood_cycle + 1,
    last_drood_reset = now(),
    updated_at = now()
  where id = 1
  returning * into v_totals;

  return row_to_json(v_totals);
end;
$$;

-- ============================================
-- FUNCTION: Reset Ayta (admin only)
-- ============================================
create or replace function reset_ayta(
  p_admin_username text,
  p_reason text default null
)
returns json
language plpgsql
as $$
declare
  v_totals global_totals;
begin
  -- Log the reset
  insert into reset_log (type, reset_by, drood_total_at_reset, ayta_total_at_reset, reason)
  select 'ayta', p_admin_username, drood_total, ayta_total, p_reason
  from global_totals where id = 1;

  -- Reset ayta total
  update global_totals
  set
    ayta_total = 0,
    last_ayta_reset = now(),
    updated_at = now()
  where id = 1
  returning * into v_totals;

  return row_to_json(v_totals);
end;
$$;

-- ============================================
-- INDEXES for performance
-- ============================================
create index if not exists entries_user_id_idx on entries(user_id);
create index if not exists entries_created_at_idx on entries(created_at desc);
create index if not exists reset_log_created_at_idx on reset_log(created_at desc);

-- ============================================
-- SEED: Create default admin account
-- Username: admin | PIN: 1234
-- CHANGE THIS PIN AFTER SETUP!
-- PIN hash is SHA-256 of "1234" 
-- ============================================
-- Note: The app uses SHA-256 hashing client-side
-- Run this after setup, or create admin via the app signup and manually set is_admin=true
