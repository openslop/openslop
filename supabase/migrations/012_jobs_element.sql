-- The element a job generates for and the inputs it was made from.
alter table jobs
  add column if not exists element_id text,
  add column if not exists element_type text,
  add column if not exists inputs jsonb,
  -- Apart from status, since a cancelled job still settles and costs what the vendor charged.
  add column if not exists cancelled boolean not null default false;

create index if not exists jobs_project_element_idx
  on jobs (project_id, element_id, created_at desc)
  where element_id is not null;

-- Each element's newest job the user has not cancelled, which an opening editor resumes.
create or replace view latest_element_jobs
  with (security_invoker = on)
as
  select distinct on (project_id, element_id) *
  from jobs
  where element_id is not null
    and not cancelled
  order by project_id, element_id, created_at desc;
