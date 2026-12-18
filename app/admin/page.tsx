import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { adminClient } from '@/lib/supabase/admin';
import { AdminControl } from '@/components/admin-controls';
import { dateLabel, parseFilters, filterUrl } from '@/lib/domain';
export const metadata: Metadata = {
  title: 'Community desk',
  robots: { index: false, follow: false },
};
export default function Page(props: Parameters<typeof AdminPage>[0]) {
  return (
    <PageBoundary>
      <AdminPage {...props} />
    </PageBoundary>
  );
}
async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const db = adminClient();
  if (!db)
    return (
      <div className="container page">
        <h1>Community desk</h1>
        <p>The server service key is required to open these tools.</p>
      </div>
    );
  const filters = parseFilters(await searchParams);
  const since = activityWindowStart();
  const [reports, gifts, audit, accounts, saves] = await Promise.all([
    db
      .from('reports')
      .select('id,gift_id,reason,created_at')
      .is('resolved_at', null)
      .order('created_at')
      .limit(30),
    db
      .from('gifts')
      .select('id,title,moderation_status', { count: 'exact' })
      .order('created_at', { ascending: false })
      .order('id')
      .range((filters.page - 1) * 30, filters.page * 30 - 1),
    db
      .from('admin_audit')
      .select('id,action,created_at')
      .order('created_at', { ascending: false })
      .limit(15),
    db.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', since),
    db
      .from('saved_gifts')
      .select('gift_id', { count: 'exact', head: true })
      .gte('created_at', since),
  ]);
  return (
    <div className="container page admin-page">
      <div className="page-intro">
        <h1>The community desk.</h1>
        <p>Look after the finds, the people and the little things that keep Parizz running.</p>
      </div>
      <nav className="admin-tabs" aria-label="Admin sections">
        <a href="#reports">Reports</a>
        <a href="#visibility">Gift visibility</a>
        <a href="#operations">Operations</a>
      </nav>
      <section id="reports">
        <div className="section-heading">
          <h2>Reports to review</h2>
          <span>Up to 30 oldest open reports</span>
        </div>
        {reports.error ? (
          <p role="alert">Couldn’t load reports.</p>
        ) : reports.data?.length ? (
          <div className="admin-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Find</th>
                  <th>Reason</th>
                  <th>Reported</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {reports.data.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={'/gifts/' + r.gift_id}>View find</Link>
                    </td>
                    <td>{r.reason.replaceAll('-', ' ')}</td>
                    <td>{dateLabel(r.created_at)}</td>
                    <td>
                      <AdminControl type="report" id={r.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="inline-empty">Nothing waiting for review.</p>
        )}
      </section>
      <section id="visibility">
        <div className="section-heading">
          <h2>Gift visibility</h2>
          <span>{gifts.count || 0} total contributions</span>
        </div>
        {gifts.error ? (
          <p role="alert">Couldn’t load gifts.</p>
        ) : gifts.data?.length ? (
          <div className="admin-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Gift</th>
                  <th>Visibility</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {gifts.data.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <Link href={'/gifts/' + g.id}>{g.title}</Link>
                    </td>
                    <td>{g.moderation_status}</td>
                    <td>
                      <AdminControl
                        type="moderate"
                        id={g.id}
                        hidden={g.moderation_status !== 'published'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="inline-empty">Published and hidden gifts will appear here.</p>
        )}
        {(gifts.count || 0) > 30 && (
          <nav className="pagination" aria-label="Admin gift pages">
            {filters.page > 1 ? (
              <Link href={filterUrl({ page: filters.page - 1 }, '/admin') + '#visibility'}>
                Previous
              </Link>
            ) : (
              <span />
            )}
            <span>Page {filters.page}</span>
            {filters.page * 30 < (gifts.count || 0) && (
              <Link href={filterUrl({ page: filters.page + 1 }, '/admin') + '#visibility'}>
                Next page
              </Link>
            )}
          </nav>
        )}
      </section>
      <section id="operations">
        <h2>Application status</h2>
        <dl className="integration-status">
          <div>
            <dt>Supabase</dt>
            <dd>Connected. Authorization and database queries are active.</dd>
          </div>
        </dl>
        <h3>Community activity in the last 30 days</h3>
        <dl className="integration-status">
          <div>
            <dt>New accounts still registered</dt>
            <dd>{accounts.count ?? 'Unavailable'}</dd>
          </div>
          <div>
            <dt>Gifts saved and still kept</dt>
            <dd>{saves.count ?? 'Unavailable'}</dd>
          </div>
        </dl>
        <h3>Administrative audit</h3>
        {audit.data?.length ? (
          <ul className="audit-list">
            {audit.data.map((a) => (
              <li key={a.id}>
                <span>{a.action}</span>
                <time dateTime={a.created_at}>{dateLabel(a.created_at)}</time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="inline-empty">Privileged actions will be recorded here.</p>
        )}
      </section>
    </div>
  );
}

// Request-time window on this authenticated page.
function activityWindowStart() {
  return new Date(Date.now() - 30 * 86400000).toISOString();
}
