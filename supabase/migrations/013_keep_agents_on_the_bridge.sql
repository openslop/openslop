-- A token with a client_id is an agent's, and agents get no rows. Tables whose policies look up one of these close with it.
create policy "projects_no_agents" on projects
  as restrictive for all using ((select auth.jwt()) ->> 'client_id' is null);
create policy "conversations_no_agents" on conversations
  as restrictive for all using ((select auth.jwt()) ->> 'client_id' is null);
create policy "jobs_no_agents" on jobs
  as restrictive for all using ((select auth.jwt()) ->> 'client_id' is null);
create policy "funds_no_agents" on funds
  as restrictive for all using ((select auth.jwt()) ->> 'client_id' is null);
create policy "provider_keys_no_agents" on provider_keys
  as restrictive for all using ((select auth.jwt()) ->> 'client_id' is null);
