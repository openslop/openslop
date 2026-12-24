-- The element a job generates for, and the inputs it was made from, so a
-- job outlives the tab that started it.
alter table jobs
  add column if not exists element_id text,
  add column if not exists element_type text,
  add column if not exists inputs jsonb,
  -- Apart from status, since a cancelled job still settles and costs what the vendor charged.
  add column if not exists cancelled boolean not null default false;

alter table jobs drop constraint if exists jobs_element_check;
alter table jobs add constraint jobs_element_check check (
  num_nulls(element_id, element_type, inputs) in (0, 3)
);

create index if not exists jobs_project_element_idx
  on jobs (project_id, element_id, created_at desc)
  where element_id is not null;

-- Each element's newest job the user has not cancelled, which is the one an opening
-- editor commits or resumes.
create or replace view latest_element_jobs
  with (security_invoker = on)
as
  select distinct on (project_id, element_id) *
  from jobs
  where element_id is not null
    and not cancelled
  order by project_id, element_id, created_at desc;
