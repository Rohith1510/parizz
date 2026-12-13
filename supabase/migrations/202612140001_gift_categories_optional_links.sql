begin;
alter table public.gifts
  alter column source_url drop not null,
  drop constraint gifts_interests_check,
  add constraint gifts_interests_check check (
    cardinality(interests) between 1 and 5 and interests <@ array[
      'food-drink','home-living','style-wellness','books-creativity','tech-games',
      'sports-outdoors','experiences','pets','other',
      'art','books','coffee','cooking','design','games','gardening','music','travel','wellness','tech'
    ]::text[]
  );
commit;
