import Link from 'next/link';
import { Icon } from '@/components/icon';
import { GiftSketch } from './gift-sketch';
import { GuideDiagram } from './guide-diagram';
import './about.css';

const steps = [
  [
    'People share a find',
    'Someone posts a gift they gave, spotted or made, along with photos and where to get it.',
  ],
  [
    'Find a good match',
    'Search for something they love, or narrow it down by budget, person, category or occasion.',
  ],
  [
    'Save your favourites',
    'Tap the heart to keep a gift for later. Sign in to see your saved gifts on any device.',
  ],
  [
    'Buy from the seller',
    'Follow the link to the shop or maker. Check the latest price and delivery before you buy.',
  ],
];

function SketchArrow() {
  return (
    <svg
      className="sketch-arrow"
      viewBox="0 0 90 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path pathLength="1" d="M4 9C33 0 73 12 79 50" />
      <path pathLength="1" d="M66 40q8 5 14 13l7-17" />
    </svg>
  );
}

export function HowParizzWorks({ embedded = false }: { embedded?: boolean }) {
  const headingId = embedded ? 'home-guide-title' : 'guide-title';
  const title = (
    <>
      How <span className="ink-stroke">Parizz</span> works
    </>
  );
  const StepHeading = embedded ? 'h3' : 'h2';
  return (
    <section
      id={embedded ? 'how-it-works' : undefined}
      aria-labelledby={headingId}
      className={embedded ? 'about-home' : 'container page about-page'}
    >
      {!embedded && (
        <Link href="/" className="back-link">
          <Icon name="back" size={17} />
          Back to Parizz
        </Link>
      )}
      <header className="about-intro">
        {embedded ? <h2 id={headingId}>{title}</h2> : <h1 id={headingId}>{title}</h1>}
        <p>Unusual gifts, shared by people and makers across India.</p>
      </header>
      <GuideDiagram embedded={embedded}>
        <GiftSketch />
        <ol className="about-steps" role="list">
          {steps.map(([heading, copy], index) => (
            <li key={heading}>
              <StepHeading>
                <span className="step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="step-marker">{heading}</span>
              </StepHeading>
              <p>{copy}</p>
              <SketchArrow />
              {index < steps.length - 1 && (
                <svg
                  className="step-trail"
                  viewBox="0 0 24 84"
                  preserveAspectRatio="none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path pathLength="1" d="M13 2Q1 36 13 80" />
                  <path pathLength="1" d="M5 72l8 9 6-12" />
                </svg>
              )}
            </li>
          ))}
        </ol>
      </GuideDiagram>
      <div className="about-actions">
        <Link className="btn primary" href="/discover">
          Browse gifts <Icon name="forward" size={18} />
        </Link>
        <Link className="btn secondary" href="/share">
          <Icon name="plus" size={18} /> Share a find
        </Link>
      </div>
      <details className="about-labels">
        <summary>
          What do the gift labels mean? <Icon name="chevron" />
        </summary>
        <dl>
          <dt>I gifted this</dt>
          <dd>
            They gave the gift and may share how the recipient reacted. The price is what they paid.
          </dd>
          <dt>I found this</dt>
          <dd>They spotted the item and shared the price they saw.</dd>
          <dt>I made this</dt>
          <dd>The maker is sharing their own work and sets the price.</dd>
        </dl>
        <p>Prices reflect the date shown. Parizz doesn’t take payments.</p>
      </details>
      {!embedded && (
        <section className="prose-page" aria-labelledby="about-sign-in">
          <h2 id="about-sign-in">Browsing and signing in</h2>
          <p>
            You can browse and search gift ideas without an account. Sign in with email or Google to
            save gifts, publish finds and report posts. We use Google APIs only for sign-in. Learn
            how we handle your account information in our{' '}
            <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </section>
      )}
    </section>
  );
}
