-- The element a job generates for, and the inputs it was made from, so a
-- job outlives the tab that started it.
alter table jobs
  add column if not exists element_id text,
  add column if not exists element_type text,
  add column if not exists inputs jsonb;

alter table jobs drop constraint if exists jobs_element_check;
alter table jobs add constraint jobs_element_check check (
  num_nulls(element_id, element_type, inputs) in (0, 3)
);

create index if not exists jobs_project_element_idx
  on jobs (project_id, element_id, created_at desc)
  where element_id is not null;

-- Each element's newest job, which is the one an opening editor commits or resumes,
-- unless the user has supplied a result since.
create or replace view latest_element_jobs
  with (security_invoker = on)
as
  select distinct on (project_id, element_id) *
  from jobs
  where element_id is not null
    and not exists (
      select 1 from element_history
      where element_history.project_id = jobs.project_id
        and element_history.element_id = jobs.element_id
        and element_history.pinned
        and element_history.created_at > jobs.created_at
    )
  order by project_id, element_id, created_at desc;
