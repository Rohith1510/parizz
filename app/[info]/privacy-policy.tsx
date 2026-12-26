import Link from 'next/link';
import { z } from 'zod';

export function PrivacyPolicy() {
  const contact = z.email().safeParse(process.env.PRIVACY_CONTACT_EMAIL?.trim());
  return (
    <>
      <p>
        Last updated <time dateTime="2026-12-25">25 December 2026</time>
      </p>
      <p>
        Parizz helps people discover and share gift ideas at parizz.in. You can browse and search
        without an account. We ask you to sign in to save gifts, publish a find or report a post.
      </p>

      <h2 id="contact">Contact Parizz</h2>
      <p>
        For privacy questions, a copy or correction of your data, or deletion of your account and
        Google sign-in data, email Parizz at{' '}
        {contact.success ? (
          <a href={`mailto:${contact.data}`}>{contact.data}</a>
        ) : (
          'the support address shown on the Google consent screen'
        )}
        . Write from your account email so we can verify your request. Never send a password or
        sign-in code.
      </p>

      <h2>What we receive from Google</h2>
      <p>
        Parizz uses Google sign-in to create and access accounts. Parizz does not offer
        AI-generated images or videos.
      </p>
      <p>
        When you choose Continue with Google, Google asks permission to share your basic account
        information with Parizz through Supabase Auth. We request the OpenID, email and profile
        permissions. These give us your Google account identifier, email address, email verification
        status and basic profile details such as your name and profile picture URL.
      </p>
      <p>
        Supabase Auth stores these details with your sign-in identity. We use the identifier and
        verified email to create or recognise your account and connect you to your saved gifts and
        posts. For new Google accounts, we suggest your Google name when you open your profile
        or share your first find. You can replace it with a nickname. Only the name you save
        becomes public. Your Google profile picture stays private.
      </p>
      <p>
        Google handles your Google password. Parizz never receives it or requests access to Gmail
        messages, contacts, calendars or Drive files. We use Google account data for account
        setup, access and security. We do not sell it, use it for advertising or share private
        sign-in details with sellers.
      </p>

      <h2>What you share on Parizz</h2>
      <p>
        <strong>Email accounts.</strong> If you choose email and password, Parizz passes those
        credentials to Supabase Auth to register or authenticate you. We use your email for account
        confirmation and password recovery. When you register, we also ask for a name or nickname
        for your public profile and posts.
      </p>
      <p>
        <strong>Saved gifts and reports.</strong> We store the gift, your account ID and the time
        you saved it so you can see your private collection across devices. A report also includes
        the reason you select. Parizz administrators use reports to review broken links, misleading
        promotions and inappropriate content. Reports are private.
      </p>
      <p>
        <strong>Public posts.</strong> Your display name, photos, videos, product details, seller
        links, price, gift story, recipient category, reaction and disclosures can appear publicly
        and in search results. We use categories, occasions and prices to match gifts to searches.
        Your account email stays private. Anyone with a public media URL can view the file, so
        upload only content you have permission to share.
      </p>

      <h2>Who processes your data</h2>
      <p>
        Supabase provides authentication, database storage and media hosting. Vercel hosts Parizz
        and processes requests, including IP addresses, browser information and requested URLs, to
        deliver and protect the site. Google processes your sign-in when you choose Google.
      </p>
      <p>
        Following a seller or map link opens another service. That service receives your browser
        request and handles any information you give it under its own privacy policy. Purchases
        happen with the seller. Parizz does not collect payment details.
      </p>

      <h2>Cookies and analytics</h2>
      <p>
        Session cookies keep you signed in. A separate security cookie lasts up to 24 hours and
        helps us limit repeated sign-in attempts. We also use a hashed email address to limit
        repeated password requests. Clearing cookies may sign you out.
      </p>
      <p>
        We use Vercel Web Analytics to understand which pages people visit and how the site is used
        across devices. It reports aggregate page views, referring sites, approximate location,
        browser and device type using a temporary visitor identifier that resets daily. We also
        count registrations and saved gifts to understand how people use Parizz.
      </p>

      <h2>How we protect your information</h2>
      <p>
        We use HTTPS to encrypt data in transit. Our servers check sign-in sessions and permissions
        before allowing changes. Database access rules restrict saved gifts to their owner and limit
        access to moderation tools to authorised administrators.
      </p>

      <h2>How long we keep data</h2>
      <p>
        We keep your sign-in record, including Google profile data, for the life of your account.
        Saved gifts stay in your collection until you remove them or the post or account is deleted.
        We retain posts until deleted, including posts hidden from public view. Reports remain
        linked to the reported post and reporting account until either is deleted.
      </p>
      <p>
        Deleting your account removes the linked sign-in record, profile, posts, saves and reports
        from the active database. Unused media files are queued for cleanup. Cached pages, search
        results and backup copies may take longer to expire.
      </p>

      <h2>Your choices and deletion requests</h2>
      <p>
        You can change your display name and edit or delete finds in{' '}
        <Link href="/account">Your account</Link>. Tap the heart in{' '}
        <Link href="/saved">Saved gifts</Link> to remove a gift.
      </p>
      <p>
        To revoke Google access, open{' '}
        <a href="https://myaccount.google.com/connections">Google Account connections</a>, select
        Parizz and remove the connection. This stops future access through Google. To erase
        information already stored by Parizz, <a href="#contact">request account deletion</a>.
      </p>
      <p>
        We will update this page and its date when our practices change. If we change how we use
        Google account data, we will notify affected users before applying the change.
      </p>
    </>
  );
}
