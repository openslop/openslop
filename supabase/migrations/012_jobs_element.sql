-- The element a job's result lands on, and the inputs it was made from, so a
-- job outlives the tab that started it.
alter table jobs
  add column if not exists element_id text,
  add column if not exists element_type text,
  add column if not exists inputs jsonb;

alter table jobs drop constraint if exists jobs_element_check;
alter table jobs add constraint jobs_element_check check (
  (element_id is null) = (element_type is null)
  and (element_id is null) = (inputs is null)
);

create index if not exists jobs_project_element_idx
  on jobs (project_id, element_id, created_at desc)
  where element_id is not null;

-- Each element's newest job, which is the one an opening editor lands or resumes.
create or replace view latest_element_jobs
  with (security_invoker = on)
as
  select distinct on (project_id, element_id) *
  from jobs
  where element_id is not null
  order by project_id, element_id, created_at desc;
