import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { tagsForCategory } from '../lib/gift-categories';
const alice = 'a0000000-0000-4000-8000-000000000001',
  bob = 'b0000000-0000-4000-8000-000000000001';
const photo = alice + '/c0000000-0000-4000-8000-000000000001.webp';
test('Parizz migrations, RLS, storage, publication invariants in PostgreSQL', async (t) => {
  const db = new PGlite();
  await db.exec(`
 create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key, raw_user_meta_data jsonb, raw_app_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth,storage,public to anon,authenticated,service_role;
 grant execute on function auth.uid() to anon,authenticated,service_role;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit integer,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant select,insert,delete on storage.objects to authenticated;
 create function storage.foldername(text) returns text[] language sql immutable as $$ select string_to_array($1,'/') $$;
 `);
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/202611240001_paris.sql', import.meta.url),
      'utf8',
    ),
  );
  await db.query('insert into auth.users(id) values($1),($2)', [alice, bob]);
  async function as<T>(role: string, user: string, fn: () => Promise<T>) {
    await db.exec('set role ' + role);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
    try {
      return await fn();
    } finally {
      await db.exec('reset role');
    }
  }
  const insert = `insert into public.gifts(author_id,submission_key,contribution_type,title,description,price_paise,price_context,source_name,source_url,photo_path,recipient,occasion,interests) values($1,$2,'found','Handmade coffee mug','A thoughtful handmade mug for someone who loves slow coffee.',49900,'seen','Independent shop','https://example.com/shop',$3,'colleague','secret-santa',array['coffee']) returning id`;
  const submission = 'd0000000-0000-4000-8000-000000000001';
  let gift = '';
  let report = '';
  await t.test('auth profile trigger creates public profile without email', async () => {
    const result = await db.query<{ id: string }>('select id from public.profiles');
    assert.equal(result.rows.length, 2);
  });
  await t.test(
    'a signed-in author publishes once; another session can discover through indexed search',
    async () => {
      await db.query('insert into public.photo_uploads(path,user_id) values($1,$2)', [
        photo,
        alice,
      ]);
      const result = await as('authenticated', alice, () =>
        db.query<{ id: string }>(insert, [alice, submission, photo]),
      );
      gift = result.rows[0].id;
      const result2 = await as('anon', '', () =>
        db.query(
          "select id from public.gifts where search_document @@ websearch_to_tsquery('simple','coffee') and interests @> array['coffee'] and price_paise<=50000",
        ),
      );
      assert.equal(result2.rows.length, 1);
      await as('authenticated', alice, () =>
        db.query("update public.gifts set interests=array['coffee','travel'] where id=$1", [gift]),
      );
      assert.equal(
        (
          await as('anon', '', () =>
            db.query(
              "select id from public.gifts where search_document @@ websearch_to_tsquery('simple','travel')",
            ),
          )
        ).rows.length,
        1,
      );
      const leases = await db.query('select * from public.photo_uploads');
      assert.equal(leases.rows.length, 0);
    },
  );
  await t.test(
    'cleanup preserves existing gifts and profiles while removing retired tables',
    async () => {
      await db.exec(
        await readFile(
          new URL('../supabase/migrations/202611290001_remove_external_ai.sql', import.meta.url),
          'utf8',
        ),
      );

      assert.equal(
        (await as('anon', '', () => db.query('select id from public.gifts where id=$1', [gift])))
          .rows.length,
        1,
      );
      assert.equal((await db.query('select id from public.profiles')).rows.length, 2);
      await db.exec(
        await readFile(
          new URL('../supabase/migrations/202611290002_remove_experiments.sql', import.meta.url),
          'utf8',
        ),
      );
      await db.exec(
        await readFile(
          new URL('../supabase/migrations/202612030001_gift_media.sql', import.meta.url),
          'utf8',
        ),
      );
      await db.exec(
        await readFile(
          new URL('../supabase/migrations/202612130001_video_input_formats.sql', import.meta.url),
          'utf8',
        ),
      );
      const buckets = await db.query<{ id: string; public: boolean; allowed_mime_types: string[] }>(
        "select id,public,allowed_mime_types from storage.buckets where id in ('gift-video-uploads','gift-videos') order by id",
      );
      const staging = buckets.rows.find((bucket) => bucket.id === 'gift-video-uploads')!;
      const published = buckets.rows.find((bucket) => bucket.id === 'gift-videos')!;
      assert.equal(staging.public, false);
      assert.deepEqual(staging.allowed_mime_types, ['video/mp4', 'application/octet-stream']);
      assert.equal(published.public, true);
      assert.deepEqual(published.allowed_mime_types, ['video/mp4']);
      assert.equal(
        (
          await db.query<{ additional_photo_paths: string[] }>(
            'select additional_photo_paths from public.gifts where id=$1',
            [gift],
          )
        ).rows[0].additional_photo_paths.length,
        0,
      );
      for (const table of [
        'gift_translations',
        'translation_leases',
        'operational_incidents',
        'experiment_events',
        'experiment_exposures',
        'experiment_assignments',
      ]) {
        assert.equal(
          (
            await db.query<{ relation: string | null }>('select to_regclass($1) relation', [
              'public.' + table,
            ])
          ).rows[0].relation,
          null,
        );
      }
    },
  );
  await t.test(
    'broader categories match earlier tags and linkless gifts can be saved',
    async () => {
      await db.exec(
        await readFile(
          new URL(
            '../supabase/migrations/202612140001_gift_categories_optional_links.sql',
            import.meta.url,
          ),
          'utf8',
        ),
      );
      const match = () =>
        as('anon', '', () =>
          db.query<{ id: string }>(
            'select id from public.gifts where id=$1 and interests && $2::text[]',
            [gift, tagsForCategory('food-drink')],
          ),
        );
      assert.equal((await match()).rows[0]?.id, gift);
      await db.exec('begin');
      try {
        await as('authenticated', alice, () =>
          db.query(
            "update public.gifts set source_url=null, interests=array['food-drink'] where id=$1",
            [gift],
          ),
        );
        assert.equal((await match()).rows[0]?.id, gift);
        const { rows } = await db.query<{ source_url: string | null }>(
          'select source_url from public.gifts where id=$1',
          [gift],
        );
        assert.equal(rows[0].source_url, null);
      } finally {
        await db.exec('rollback');
      }
    },
  );
  await t.test('a gift can omit its note without losing its searchable title', async () => {
    await db.exec(
      await readFile(
        new URL('../supabase/migrations/202612140002_optional_gift_note.sql', import.meta.url),
        'utf8',
      ),
    );
    await db.exec('begin');
    try {
      await as('authenticated', alice, () =>
        db.query("update public.gifts set description='' where id=$1", [gift]),
      );
      const result = await as('anon', '', () =>
        db.query<{ description: string }>(
          "select description from public.gifts where id=$1 and search_document @@ websearch_to_tsquery('simple', 'mug')",
          [gift],
        ),
      );
      assert.equal(result.rows[0]?.description, '');
    } finally {
      await db.exec('rollback');
    }
  });
  await t.test('duplicate submission constraint prevents a second publication', async () => {
    await db.query('insert into public.photo_uploads(path,user_id) values($1,$2)', [photo, alice]);
    await assert.rejects(
      as('authenticated', alice, () => db.query(insert, [alice, submission, photo])),
      /duplicate key/,
    );
    const rows = await db.query('select id from public.gifts');
    assert.equal(rows.rows.length, 1);
  });
  await t.test('cross-account editing, deletion and impersonation are denied', async () => {
    const edit = await as('authenticated', bob, () =>
      db.query("update public.gifts set title='Stolen' where id=$1 returning id", [gift]),
    );
    assert.equal(edit.rows.length, 0);
    const del = await as('authenticated', bob, () =>
      db.query('delete from public.gifts where id=$1 returning id', [gift]),
    );
    assert.equal(del.rows.length, 0);
    await assert.rejects(
      as('authenticated', bob, () => db.query(insert, [alice, crypto.randomUUID(), photo])),
      /row-level security/,
    );
  });
  await t.test('moderation and ranking columns cannot be changed by their author', async () => {
    await assert.rejects(
      as('authenticated', alice, () =>
        db.query("update public.gifts set moderation_status='hidden' where id=$1", [gift]),
      ),
      /permission denied/,
    );
    await assert.rejects(
      as('authenticated', alice, () =>
        db.query('update public.gifts set curated_rank=0 where id=$1', [gift]),
      ),
      /permission denied/,
    );
    await assert.rejects(
      as('authenticated', alice, () =>
        db.query('insert into public.admin_members(user_id) values($1)', [alice]),
      ),
      /permission denied/,
    );
    await assert.rejects(
      as('authenticated', alice, () =>
        db.query("select public.moderate_gift($1,'hidden')", [gift]),
      ),
      /Forbidden/,
    );
  });
  await t.test('save is unique, private, and reversible', async () => {
    const insertedSave = await as('authenticated', bob, () =>
      db.query(
        'insert into public.saved_gifts(user_id,gift_id) values($1,$2) on conflict do nothing returning gift_id',
        [bob, gift],
      ),
    );
    const repeatedSave = await as('authenticated', bob, () =>
      db.query(
        'insert into public.saved_gifts(user_id,gift_id) values($1,$2) on conflict do nothing returning gift_id',
        [bob, gift],
      ),
    );
    assert.equal(insertedSave.rows.length, 1);
    assert.equal(repeatedSave.rows.length, 0);
    assert.equal(
      (await as('authenticated', bob, () => db.query('select * from public.saved_gifts'))).rows
        .length,
      1,
    );
    assert.equal(
      (await as('authenticated', alice, () => db.query('select * from public.saved_gifts'))).rows
        .length,
      0,
    );
    await as('authenticated', bob, () =>
      db.query('delete from public.saved_gifts where gift_id=$1', [gift]),
    );
    assert.equal((await db.query('select * from public.saved_gifts')).rows.length, 0);
  });
  await t.test(
    'reports are private, unique and require protected administration to resolve',
    async () => {
      const created = await as('authenticated', bob, () =>
        db.query<{ id: string }>(
          "insert into public.reports(gift_id,reporter_id,reason) values($1,$2,'unavailable') returning id",
          [gift, bob],
        ),
      );
      report = created.rows[0].id;
      assert.equal(
        (await as('authenticated', alice, () => db.query('select * from public.reports'))).rows
          .length,
        0,
      );
      await assert.rejects(
        as('authenticated', bob, () =>
          db.query(
            "insert into public.reports(gift_id,reporter_id,reason) values($1,$2,'unavailable')",
            [gift, bob],
          ),
        ),
        /duplicate key/,
      );
      await assert.rejects(
        as('authenticated', alice, () => db.query('select public.resolve_report($1)', [report])),
        /Forbidden/,
      );
    },
  );
  await t.test('storage paths enforce ownership', async () => {
    await as('authenticated', alice, () =>
      db.query("insert into storage.objects(bucket_id,name) values('gift-photos',$1)", [photo]),
    );
    await assert.rejects(
      as('authenticated', bob, () =>
        db.query("insert into storage.objects(bucket_id,name) values('gift-photos',$1)", [photo]),
      ),
      /row-level security/,
    );
    const result = await as('authenticated', bob, () =>
      db.query('delete from storage.objects where name=$1 returning id', [photo]),
    );
    assert.equal(result.rows.length, 0);
  });
  await t.test('editing still increments content version after integration removal', async () => {
    await as('authenticated', alice, () =>
      db.query("update public.gifts set title='Updated coffee mug' where id=$1", [gift]),
    );
    assert.equal(
      (
        await db.query<{ content_version: number }>(
          'select content_version from public.gifts where id=$1',
          [gift],
        )
      ).rows[0].content_version,
      2,
    );
    assert.equal(
      (
        await db.query<{ relation: string | null }>(
          "select to_regclass('public.gift_translations') relation",
        )
      ).rows[0].relation,
      null,
    );
  });
  await t.test('fixed-window quotas coordinate across callers', async () => {
    assert.equal(
      (await db.query<{ ok: boolean }>("select public.consume_rate_limit('test',1,60) ok")).rows[0]
        .ok,
      true,
    );
    assert.equal(
      (await db.query<{ ok: boolean }>("select public.consume_rate_limit('test',1,60) ok")).rows[0]
        .ok,
      false,
    );
  });
  await t.test(
    'only a protected admin can hide, author retains access, deletion queues photo',
    async () => {
      await db.query('insert into public.admin_members(user_id) values($1)', [bob]);
      await as('authenticated', bob, () => db.query('select public.resolve_report($1)', [report]));
      await as('authenticated', bob, () => db.query('select public.resolve_report($1)', [report]));
      assert.ok(
        (
          await db.query<{ resolved_at: string }>(
            'select resolved_at from public.reports where id=$1',
            [report],
          )
        ).rows[0].resolved_at,
      );
      await as('authenticated', bob, () =>
        db.query("select public.moderate_gift($1,'hidden')", [gift]),
      );
      assert.equal(
        (await as('anon', '', () => db.query('select * from public.gifts'))).rows.length,
        0,
      );
      assert.equal(
        (await as('authenticated', alice, () => db.query('select * from public.gifts'))).rows
          .length,
        1,
      );
      await as('authenticated', alice, () =>
        db.query("update public.gifts set title='Still hidden' where id=$1", [gift]),
      );
      assert.equal(
        (await as('anon', '', () => db.query('select * from public.gifts'))).rows.length,
        0,
      );
      await as('authenticated', bob, () =>
        db.query("select public.moderate_gift($1,'published')", [gift]),
      );
      assert.equal(
        (await as('anon', '', () => db.query('select * from public.gifts'))).rows.length,
        1,
      );
      await as('authenticated', alice, () =>
        db.query('delete from public.gifts where id=$1', [gift]),
      );
      assert.equal((await db.query('select * from public.gifts')).rows.length, 0);
      assert.equal(
        (await db.query<{ path: string }>('select path from public.photo_deletions')).rows[0].path,
        photo,
      );
      assert.equal((await db.query('select * from public.admin_audit')).rows.length, 3);
    },
  );
  await t.test(
    'abandoned uploads are claimed before deletion and cannot publish afterward',
    async () => {
      const orphan = alice + '/' + crypto.randomUUID() + '.webp';
      await db.query(
        "insert into public.photo_uploads(path,user_id,created_at) values($1,$2,now()-interval '25 hours')",
        [orphan, alice],
      );
      await as('service_role', '', () => db.query('select public.queue_abandoned_photos()'));
      assert.equal(
        (await db.query('select path from public.photo_uploads where path=$1', [orphan])).rows
          .length,
        0,
      );
      assert.equal(
        (await db.query('select path from public.photo_deletions where path=$1', [orphan])).rows
          .length,
        1,
      );
      await assert.rejects(
        as('authenticated', alice, () => db.query(insert, [alice, crypto.randomUUID(), orphan])),
        /Photo does not belong/,
      );
    },
  );
  await t.test(
    'deterministic UUID tiebreakers paginate filtered published rows without overlap',
    async () => {
      for (let i = 0; i < 14; i++) {
        const author = i % 2 ? alice : bob;
        const path = author + '/' + crypto.randomUUID() + '.webp';
        await db.query('insert into public.photo_uploads(path,user_id) values($1,$2)', [
          path,
          author,
        ]);
        await as('authenticated', author, () =>
          db.query(insert, [author, crypto.randomUUID(), path]),
        );
      }
      await db.query("update public.gifts set created_at='2026-01-01T00:00:00Z'");
      const sql =
        "select id from public.gifts where moderation_status='published' and price_paise<=50000 and interests @> array['coffee'] and recipient='colleague' order by curated_rank,created_at desc,id";
      const first = await as('anon', '', () => db.query<{ id: string }>(sql + ' limit 12'));
      const second = await as('anon', '', () =>
        db.query<{ id: string }>(sql + ' offset 12 limit 12'),
      );
      assert.equal(first.rows.length, 12);
      assert.equal(second.rows.length, 2);
      assert.equal(new Set([...first.rows, ...second.rows].map((row) => row.id)).size, 14);
      assert.deepEqual((await as('anon', '', () => db.query(sql + ' limit 12'))).rows, first.rows);
      await db.query('delete from public.gifts where id=$1', [first.rows[0].id]);
      for (let i = 0; i < 2; i++) {
        const path = bob + '/' + crypto.randomUUID() + '.webp';
        await db.query('insert into public.photo_uploads(path,user_id) values($1,$2)', [path, bob]);
        await as('authenticated', bob, () => db.query(insert, [bob, crypto.randomUUID(), path]));
      }
      const keyset = sql.replace(
        ' order by',
        " and (curated_rank>1000 or (curated_rank=1000 and created_at<'2026-01-01T00:00:00Z') or (curated_rank=1000 and created_at='2026-01-01T00:00:00Z' and id>$1)) order by",
      );
      const afterMutation = await as('anon', '', () =>
        db.query(keyset + ' limit 12', [first.rows[11].id]),
      );
      assert.deepEqual(afterMutation.rows, second.rows);
    },
  );
  await t.test(
    'multiple photos and video require owned validated leases, can change cover, and clean up together',
    async () => {
      const carol = 'c0000000-0000-4000-8000-000000000003';
      await db.query('insert into auth.users(id) values($1)', [carol]);
      const cover = carol + '/' + crypto.randomUUID() + '.webp';
      const extra = carol + '/' + crypto.randomUUID() + '.webp';
      const second = carol + '/' + crypto.randomUUID() + '.webp';
      const video = carol + '/' + crypto.randomUUID() + '.mp4';
      for (const path of [cover, extra, second])
        await db.query('insert into public.photo_uploads(path,user_id) values($1,$2)', [
          path,
          carol,
        ]);
      await db.query(
        "insert into public.photo_uploads(path,user_id,bucket) values($1,$2,'gift-video-uploads')",
        [video, carol],
      );
      const sql = `insert into public.gifts(author_id,submission_key,contribution_type,title,description,price_context,source_name,source_url,photo_path,additional_photo_paths,video_path,interests) values($1,$2,'found','A useful gift set','A thoughtful little gift set with several angles.','seen','Small maker','https://example.com',$3,$4,$5,array['art']) returning id`;
      const key = crypto.randomUUID();
      await assert.rejects(
        as('authenticated', carol, () =>
          db.query(sql, [carol, key, cover, [extra, second], video]),
        ),
        /not been validated/,
      );
      await assert.rejects(
        as('authenticated', carol, () => db.query(sql, [carol, key, cover, [photo], null])),
        /Photo does not belong/,
      );
      await db.query("update public.photo_uploads set bucket='gift-videos' where path=$1", [video]);
      const posted = await as('authenticated', carol, () =>
        db.query<{ id: string }>(sql, [carol, key, cover, [extra, second], video]),
      );
      const mediaGift = posted.rows[0].id;
      assert.equal(
        (await db.query('select path from public.photo_uploads where user_id=$1', [carol])).rows
          .length,
        0,
      );
      const published = await as('anon', '', () =>
        db.query<{ additional_photo_paths: string[]; video_path: string }>(
          'select additional_photo_paths,video_path from public.gifts where id=$1',
          [mediaGift],
        ),
      );
      assert.deepEqual(published.rows[0].additional_photo_paths, [extra, second]);
      assert.equal(published.rows[0].video_path, video);
      assert.equal(
        (
          await as('authenticated', bob, () =>
            db.query('update public.gifts set video_path=null where id=$1 returning id', [
              mediaGift,
            ]),
          )
        ).rows.length,
        0,
      );
      await assert.rejects(
        as('authenticated', carol, () =>
          db.query('update public.gifts set additional_photo_paths=$1 where id=$2', [
            [cover, extra],
            mediaGift,
          ]),
        ),
        /distinct photos/,
      );
      await as('authenticated', carol, () =>
        db.query('update public.gifts set photo_path=$1,additional_photo_paths=$2 where id=$3', [
          extra,
          [cover, second],
          mediaGift,
        ]),
      );
      assert.equal(
        (await db.query('select path from public.photo_deletions where path=$1', [cover])).rows
          .length,
        0,
      );
      await as('authenticated', carol, () =>
        db.query('update public.gifts set additional_photo_paths=$1,video_path=null where id=$2', [
          [cover],
          mediaGift,
        ]),
      );
      assert.equal(
        (
          await db.query(
            "select path from public.photo_deletions where path=$1 and bucket='gift-videos'",
            [video],
          )
        ).rows.length,
        1,
      );
      assert.equal(
        (await db.query('select path from public.photo_deletions where path=$1', [second])).rows
          .length,
        1,
      );
      await as('authenticated', carol, () =>
        db.query('delete from public.gifts where id=$1', [mediaGift]),
      );
      assert.equal(
        (
          await db.query('select path from public.photo_deletions where path=any($1)', [
            [cover, extra, second, video],
          ])
        ).rows.length,
        4,
      );
      for (const bucket of ['gift-videos', 'gift-video-uploads'])
        await assert.rejects(
          as('authenticated', carol, () =>
            db.query('insert into storage.objects(bucket_id,name) values($1,$2)', [bucket, video]),
          ),
          /row-level security/,
        );
      const orphan = carol + '/' + crypto.randomUUID() + '.mp4';
      await db.query(
        "insert into public.photo_uploads(path,user_id,bucket,created_at) values($1,$2,'gift-video-uploads',now()-interval '25 hours')",
        [orphan, carol],
      );
      await as('service_role', '', () => db.query('select public.queue_abandoned_photos()'));
      const queued = await db.query<{ bucket: string }>(
        'select bucket from public.photo_deletions where path=$1 order by bucket',
        [orphan],
      );
      assert.deepEqual(
        queued.rows.map((r) => r.bucket),
        ['gift-video-uploads', 'gift-videos'],
      );
    },
  );
  await t.test('signup names are opt-in for Google and existing names are preserved', async () => {
    await db.query("update public.profiles set display_name='My nickname' where id=$1", [alice]);
    await db.exec(
      await readFile(
        new URL('../supabase/migrations/202612250001_signup_names.sql', import.meta.url),
        'utf8',
      ),
    );
    const profile = async (id: string) =>
      (await db.query('select display_name,name_pending from public.profiles where id=$1', [id]))
        .rows[0];
    assert.deepEqual(await profile(alice), { display_name: 'My nickname', name_pending: false });
    assert.deepEqual(await profile(bob), { display_name: 'Gift explorer', name_pending: false });
    async function signup(provider: string, metadata: object) {
      const id = crypto.randomUUID();
      await db.query(
        'insert into auth.users(id,raw_app_meta_data,raw_user_meta_data) values($1,$2,$3)',
        [id, JSON.stringify({ provider }), JSON.stringify(metadata)],
      );
      return id;
    }
    const email = await signup('email', { display_name: '  Asha  ' });
    assert.deepEqual(await profile(email), { display_name: 'Asha', name_pending: false });
    const pending = { display_name: 'Gift explorer', name_pending: true };
    for (const invalid of [' ', 'a'.repeat(61), 'me@example.com', { name: 'wrong type' }]) {
      assert.deepEqual(await profile(await signup('email', { display_name: invalid })), pending);
    }
    const google = await signup('google', {
      full_name: 'Private name',
      display_name: 'Private name',
    });
    assert.deepEqual(await profile(google), pending);
    const confirm = (user: string) =>
      as('authenticated', user, () =>
        db.query(
          "update public.profiles set display_name='Chosen', name_pending=false where id=$1 and name_pending returning id",
          [google],
        ),
      );
    assert.equal((await confirm(alice)).rows.length, 0);
    assert.equal((await confirm(google)).rows.length, 1);
    assert.equal((await confirm(google)).rows.length, 0);
    await db.query('update auth.users set raw_user_meta_data=$1 where id=$2', [
      JSON.stringify({ full_name: 'New name' }),
      google,
    ]);
    assert.deepEqual(await profile(google), { display_name: 'Chosen', name_pending: false });
  });
  await db.close();
});
