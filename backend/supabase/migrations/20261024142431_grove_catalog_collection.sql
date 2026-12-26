-- Expand the catalog without changing room authentication, timing or scoring.
-- The original room-function definition is retained except for its species predicate.
begin;
create or replace function grove_private.valid_species(value text) returns boolean
language sql immutable security invoker set search_path = '' as $$ select value = any(array['oak','pine','blossom','maple','willow','cedar','jacaranda','baobab','moonflower','wisteria','palmetto','lantern','snowbirch','elm','ash','beech','linden','sycamore','walnut','chestnut','hazel','hornbeam','alder','aspen','poplar','plane','corkoak','olive','eucalyptus','ficus','camphor','spruce','fir','redwood','sequoia','cypress','juniper','larch','hemlock','douglasfir','norfolk','araucaria','kauri','magnolia','dogwood','redbud','acacia','tabebuia','flamboyant','silkfloss','silkacacia','frangipani','bauhinia','goldenshower','tuliptree','apple','pear','peach','apricot','plum','cherry','orange','lemon','lime','grapefruit','mango','avocado','pomegranate','persimmon','coconut','datepalm','fanpalm','royalpalm','arecapalm','foxtailpalm','sagopalm','travellerpalm','weepingbirch','weepingcherry','peppertree','casuarina','goldenwillow','dragontree','joshuatree','aloetree','desertrose','bottletree','saguaro','pricklypear','goldenbamboo','blackbamboo','giantbamboo','fern','crystal','starlight','cloudcotton','coral','firefly','mossyarch','rainbow']::text[]); $$;

revoke all on function grove_private.valid_species(text) from public,anon;
grant execute on function grove_private.valid_species(text) to authenticated;
alter table grove_private.rooms drop constraint rooms_species_check;
alter table grove_private.rooms add constraint rooms_species_check check (grove_private.valid_species(species));
do $grove_catalog$
declare
  definition text := pg_get_functiondef('grove_private.room_action(text,jsonb)'::regprocedure);
  needle text := 'coalesce(payload->>''species'',''oak'') not in (''oak'',''pine'',''blossom'',''maple'',''willow'',''cedar'',''jacaranda'',''baobab'',''moonflower'',''wisteria'',''palmetto'',''lantern'',''snowbirch'')';
begin
  if (length(definition)-length(replace(definition,needle,'')))/length(needle) <> 1 then
    raise exception 'Room catalog predicate changed; review migration before applying';
  end if;
  execute replace(definition,needle,'not grove_private.valid_species(coalesce(payload->>''species'',''oak''))');
end $grove_catalog$;
commit;
