-- Apply after platform.sql. A database operator must verify the owner's Auth UUID
-- and insert that UUID into both platform_admins and agency_owners in one transaction.
-- Never infer ownership from a client session, email domain or company role.
begin;
create table if not exists public.agency_owners(
 user_id uuid primary key references public.platform_admins(user_id) on delete cascade
);
alter table public.agency_owners enable row level security;
revoke all on public.agency_owners from public,anon,authenticated;
create or replace function public.agency_access(p_action text default 'list',p_email text default null,p_target uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor_id uuid:=auth.uid(); target_id uuid; target_email text;
begin
 if not exists(select 1 from public.agency_owners where user_id=actor_id) then
   raise exception 'Agency owner required' using errcode='42501';
 end if;
 if p_action in ('grant','revoke') then
   if p_action='grant' then
     select id,email into strict target_id,target_email from auth.users
      where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null
      and deleted_at is null and (banned_until is null or banned_until<now()) for update;
     if not exists(select 1 from public.opsboss_members where user_id=target_id) then
       raise exception 'Add this person to a company first';
     end if;
   else
     select id,email into strict target_id,target_email from auth.users where id=p_target for update;
   end if;
   if target_id=actor_id or exists(select 1 from public.agency_owners where user_id=target_id) then
     raise exception 'Agency owners are protected';
   end if;
   if p_action='grant' then
     insert into public.platform_admins(user_id) values(target_id);
   else
     delete from public.platform_admins where user_id=target_id;
     if not found then raise exception 'Access already removed'; end if;
     delete from public.platform_sessions where user_id=target_id;
   end if;
   insert into public.platform_audit_log(actor,actor_email,action,details)
     values(actor_id,(select email from auth.users where id=actor_id),'agency_'||p_action,
       jsonb_build_object('user_id',target_id,'email',target_email));
 elsif p_action is distinct from 'list' then raise exception 'Invalid action';
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'owner',o.user_id is not null) order by u.email),'[]'::jsonb)
 from public.platform_admins a join auth.users u on u.id=a.user_id left join public.agency_owners o on o.user_id=a.user_id);
exception when no_data_found or too_many_rows then raise exception 'A unique verified account is required';
when unique_violation then raise exception 'Account already has global access';
end $$;
revoke all on function public.agency_access(text,text,uuid) from public,anon;
grant execute on function public.agency_access(text,text,uuid) to authenticated;
commit;
