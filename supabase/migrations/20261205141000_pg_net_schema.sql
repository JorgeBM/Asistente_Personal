-- pg_net no debe vivir en public (aviso del linter de Supabase). Sus funciones siguen en el esquema "net".
drop extension if exists pg_net;
create extension pg_net with schema extensions;
