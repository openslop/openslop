-- A user can hold many conversations per project; the panel opens the newest.
drop index if exists conversations_user_project_idx;

create index if not exists conversations_user_project_created_idx
  on conversations (user_id, project_id, created_at desc);
