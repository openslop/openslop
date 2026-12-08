-- A project can hold many conversations per user. The newest one is the one the
-- panel opens; older ones stay, so a list of them can come later.
drop index if exists conversations_user_project_idx;

create index if not exists conversations_user_project_created_idx
  on conversations (user_id, project_id, created_at desc);
