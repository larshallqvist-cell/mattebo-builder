create schema if not exists talrum;
revoke all on schema talrum from public, anon, authenticated;

create table talrum.rum(
 kod text primary key,
 ledare uuid not null references public.profiles(id) on delete cascade,
 varv int not null default 0,
 visat boolean not null default false,
 klart boolean not null default false,
 slut timestamptz not null default now()+interval '6 hours'
);
create index rum_ledare_idx on talrum.rum(ledare);

create table talrum.lag(
 kod text references talrum.rum on delete cascade,
 uid uuid references public.profiles(id) on delete cascade,
 namn text not null,
 tal text[] not null,
 plats bigint generated always as identity,
 primary key(kod,uid)
);
create index lag_uid_idx on talrum.lag(uid);

revoke all on all tables in schema talrum from public, anon, authenticated;
revoke all on all sequences in schema talrum from public, anon, authenticated;
alter table talrum.rum enable row level security;
alter table talrum.lag enable row level security;

create function talrum.nasta(t text) returns text language sql immutable strict set search_path='' as $$
 select lpad((string_agg(d,'' order by d desc)::int-string_agg(d,'' order by d)::int)::text,4,'0')
 from regexp_split_to_table(t,'') as x(d)
$$;
revoke all on function talrum.nasta(text) from public, anon, authenticated;

create function public.talspel(a text,k text default '',v text default '',n text default '',r int default -1)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();
 h talrum.rum%rowtype;
 m talrum.lag%rowtype;
 boss boolean;
 redo boolean;
 alla boolean;
begin
 if u is null then raise exception 'Logga in igen.'; end if;
 if not exists(select from public.access_requests ar where ar.user_id=u and ar.status='approved') then raise exception 'Ditt konto är inte godkänt för Mattebo.'; end if;
 if a='create' then
  if not public.is_approved_teacher() then raise exception 'Lärarbehörighet saknas.'; end if;
  delete from talrum.rum where slut<now();
  k:=upper(left(replace(gen_random_uuid()::text,'-',''),8));
  insert into talrum.rum(kod,ledare) values(k,u);
 end if;
 if a='read' then
  select * into h from talrum.rum where kod=k and slut>now();
 else
  select * into h from talrum.rum where kod=k and slut>now() for update;
 end if;
 if h.kod is null then raise exception 'Kontrollera koden. Rummet kan ha stängts.'; end if;
 boss:=h.ledare=u;
 select * into m from talrum.lag where kod=k and uid=u;
 if a='join' then
  if boss or m.uid is not null or h.varv<>0 or h.visat then raise exception 'Anslutningen är stängd.'; end if;
  if coalesce(length(trim(n)),0) not between 1 and 42 or n~'[[:cntrl:]]' then raise exception 'Kontrollera namnet.'; end if;
  if coalesce(v,'')!~'^[1-9][0-9]{3}$' or talrum.nasta(v)='0000' then raise exception 'Välj 1000–9999 med minst två olika siffror.'; end if;
  insert into talrum.lag(kod,uid,namn,tal) values(k,u,trim(n),array[v]);
 elsif not boss and m.uid is null then raise exception 'Anslut med namn och starttal.';
 elsif a='send' then
  if boss or h.visat or h.varv=0 or r is distinct from h.varv or cardinality(m.tal)<>h.varv then raise exception 'Varvet är stängt eller svaret redan inskickat.'; end if;
  if coalesce(v,'')!~'^[0-9]{1,4}$' or lpad(v,4,'0')<>talrum.nasta(m.tal[h.varv]) then raise exception 'Kontrollera sifferordningen och subtraktionen. Försök igen.'; end if;
  update talrum.lag set tal=array_append(tal,lpad(v,4,'0')) where kod=k and uid=u;
 elsif a in ('show','next','finish','close','remove') then
  if not boss or r is distinct from h.varv or h.klart and a<>'close' then raise exception 'Åtgärden är inte tillåten.'; end if;
  select bool_and(cardinality(tal)=h.varv+1),bool_and(tal[h.varv+1]='6174') into redo,alla from talrum.lag where kod=k;
  if a='close' then
   delete from talrum.rum where kod=k;
   return '{}'::jsonb;
  elsif a='remove' and not h.visat and coalesce(v,'')~'^[0-9]{1,18}$' then
   delete from talrum.lag where kod=k and plats=v::bigint;
  elsif a='show' and not h.visat and redo then
   update talrum.rum set visat=true where kod=k;
  elsif a='next' and h.visat and h.varv<7 then
   update talrum.rum set visat=false,varv=varv+1 where kod=k;
  elsif a='finish' and h.visat and alla then
   update talrum.rum set klart=true where kod=k;
  else raise exception 'Kontrollera att alla är klara och att rätt varv visas.'; end if;
 end if;
 select * into h from talrum.rum where kod=k;
 return jsonb_build_object('code',k,'host',boss,'round',h.varv,'shown',h.visat,'done',h.klart,
 'teams',coalesce((select jsonb_agg(jsonb_build_object('id',plats,'name',namn,'mine',uid=u,
 'ready',cardinality(tal)>h.varv,'nums',tal[1:h.varv+case when h.visat or uid=u then 1 else 0 end]) order by plats)
 from talrum.lag where kod=k),'[]'::jsonb));
end $$;
revoke all on function public.talspel(text,text,text,text,int) from public,anon;
grant execute on function public.talspel(text,text,text,text,int) to authenticated;