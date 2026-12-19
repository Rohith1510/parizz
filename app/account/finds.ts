'use server';

import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { serverClient } from '@/lib/supabase/server';

const cursor = z.object({ id: z.uuid(), created_at: z.iso.datetime({ offset: true }) });

export async function accountFinds(after?: z.infer<typeof cursor>) {
  const user = await requireUser('/account');
  const db = (await serverClient())!;
  let query = db
    .from('gifts')
    .select(
      'id,title,photo_path,price_paise,price_context,source_name,moderation_status,created_at',
      { count: after ? undefined : 'exact' },
    )
    .eq('author_id', user.id);

  if (after) {
    const { id, created_at } = cursor.parse(after);
    query = query.or(`created_at.lt.${created_at},and(created_at.eq.${created_at},id.gt.${id})`);
  }
  const { data, count } = await query
    .order('created_at', { ascending: false })
    .order('id')
    .limit(5);
  return { data, count };
}
