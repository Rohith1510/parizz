begin;
alter table public.gifts
  drop constraint gifts_description_check,
  add constraint gifts_description_check check (char_length(description) <= 1500);
commit;
