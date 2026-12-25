-- Supabase only. Replace SERVER_SHA256 with a SHA-256 digest, never the secret itself.
revoke all on public.pq_store from anon, authenticated;
revoke all on function public.pq_commit(jsonb) from anon, authenticated;
grant select,insert,update,delete on public.pq_store to anon;
grant execute on function public.pq_commit(jsonb) to anon;
create policy palm_server_only on public.pq_store for all to anon
using (
 encode(sha256(convert_to(coalesce(current_setting('request.headers',true)::json->>'x-palm-server',''),'UTF8')),'hex')='SERVER_SHA256'
) with check (
 encode(sha256(convert_to(coalesce(current_setting('request.headers',true)::json->>'x-palm-server',''),'UTF8')),'hex')='SERVER_SHA256'
);
notify pgrst, 'reload schema';
