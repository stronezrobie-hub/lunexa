-- Optimize moderator JWT role checks to avoid per-row auth.jwt() evaluation.
do $$
declare p record; q text; w text; roles_sql text; create_sql text;
begin
  for p in select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
           from pg_policies where schemaname = 'public'
  loop
    q := p.qual; w := p.with_check;
    if q is not null and q ~* 'auth\\.jwt\\(\\)' and q !~* 'select[[:space:]]+auth\\.jwt\\(\\)' then
      q := regexp_replace(q, 'auth\\.jwt\\(\\)', '(select auth.jwt())', 'gi');
    end if;
    if w is not null and w ~* 'auth\\.jwt\\(\\)' and w !~* 'select[[:space:]]+auth\\.jwt\\(\\)' then
      w := regexp_replace(w, 'auth\\.jwt\\(\\)', '(select auth.jwt())', 'gi');
    end if;
    if q is not distinct from p.qual and w is not distinct from p.with_check then continue; end if;
    select string_agg(quote_ident(r), ', ') into roles_sql from unnest(p.roles) r;
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    create_sql := format('create policy %I on %I.%I as %s for %s to %s',
      p.policyname, p.schemaname, p.tablename, lower(p.permissive), p.cmd, roles_sql);
    if q is not null then create_sql := create_sql || format(' using (%s)', q); end if;
    if w is not null then create_sql := create_sql || format(' with check (%s)', w); end if;
    execute create_sql;
  end loop;
end $$;