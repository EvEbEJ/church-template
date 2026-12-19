import { useState } from 'react';
import { Link } from 'react-router-dom';
import AccordionBlock from '../blocks/AccordionBlock.jsx';
import QuoteBlock from '../blocks/QuoteBlock.jsx';
import { getEmailAddress, getHttpsUrl, getPhoneNumber } from '../../utils/giving.js';

const primaryButtonClasses = 'inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-primary-900 px-8 py-4 text-xl font-bold text-neutral-100 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700 sm:min-h-16 sm:px-10 sm:text-2xl';
const secondaryLinkClasses = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary-900 px-5 py-3 font-medium text-primary-900 hover:bg-primary-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700';
const inlineLinkClasses = 'font-medium text-primary-900 underline underline-offset-4 hover:text-primary-800';
const hasText = (value) => typeof value === 'string' && value.trim().length > 0;

function ExternalIcon({ className = 'h-4 w-4' }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 20 20">
      <path d="M11 3h6v6m-1-5-8 8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
      <path d="M15 11v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-primary-800" fill="none" viewBox="0 0 24 24">
      <rect height="10" rx="2" stroke="currentColor" strokeWidth="1.8" width="14" x="5" y="11" />
      <path d="M8 11V8a4 4 0 1 1 8 0v3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <circle cx="12" cy="16" r="1" fill="currentColor" />
    </svg>
  );
}

function GivingIcon({ type }) {
  const paths = {
    text: <><path d="M5 5h14v11H9l-4 3V5Z" /><path d="M8 9h8M8 12h5" /></>,
    mail: <><rect height="14" rx="2" width="18" x="3" y="5" /><path d="m4 7 8 6 8-6" /></>,
    person: <><circle cx="12" cy="8" r="3" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    recurring: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9A7 7 0 0 1 18 6l2 1m-16 10 2 1a7 7 0 0 0 12.5-3" /></>,
    assets: <><path d="M4 18h16M6 15V9m4 6V5m4 10V7m4 8v-4" /></>,
    matching: <><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /><path d="M8 12h2l1-2 2 4 1-2h2" /></>,
  };

  return (
    <svg aria-hidden="true" className="h-6 w-6 text-primary-800" fill="none" viewBox="0 0 24 24">
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7">
        {paths[type]}
      </g>
    </svg>
  );
}

export function PrimaryGivingPanel({ giving }) {
  const givingUrl = getHttpsUrl(giving.givingUrl);
  const manageUrl = getHttpsUrl(giving.manageGivingUrl);
  if (!givingUrl) return null;

  return (
    <section aria-labelledby="giving-online-heading" className="mx-auto max-w-3xl rounded-3xl border border-neutral-300 bg-neutral-100 p-6 text-center sm:p-9">
      <h2 className="sr-only" id="giving-online-heading">Give online</h2>
      <a className={primaryButtonClasses} href={givingUrl} rel="noopener noreferrer" target="_blank">
        Give Online
        <ExternalIcon className="h-5 w-5" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      {hasText(giving.securityNote) && (
        <p className="mt-5 flex items-center justify-center gap-2 leading-relaxed text-neutral-700">
          <LockIcon />
          <span>{giving.securityNote.trim()}</span>
        </p>
      )}
      {hasText(giving.providerName) && (
        <p className="mt-2 text-sm text-neutral-700">Giving provided by {giving.providerName.trim()}.</p>
      )}
      {manageUrl && (
        <a className={`${secondaryLinkClasses} mt-5`} href={manageUrl} rel="noopener noreferrer" target="_blank">
          Manage my giving
          <ExternalIcon />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
    </section>
  );
}

export function ScriptureSection({ scripture }) {
  if (typeof scripture?.text !== 'string' || !scripture.text.trim()) return null;
  return (
    <section aria-labelledby="giving-scripture-heading" className="bg-neutral-200">
      <h2 className="sr-only" id="giving-scripture-heading">A word on generosity</h2>
      <QuoteBlock
        block={{
          text: scripture.text.trim(),
          attribution: hasText(scripture.reference) ? scripture.reference.trim() : '',
        }}
        variant="editorial"
      />
    </section>
  );
}

export function FundsSection({ funds }) {
  const availableFunds = Array.isArray(funds)
    ? funds.filter((fund) => typeof fund?.name === 'string' && fund.name.trim())
    : [];
  if (!availableFunds.length) return null;

  return (
    <section aria-labelledby="giving-funds-heading" className="bg-neutral-200">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl" id="giving-funds-heading">
          Giving designations
        </h2>
        <p className="mt-3 leading-relaxed text-neutral-700">
          These are the designations available on our giving page.
        </p>
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {availableFunds.map((fund, index) => (
            <li className="rounded-2xl border border-neutral-300 bg-neutral-100 p-5" key={`${fund.name}-${index}`}>
              {fund.name && <h3 className="text-lg font-bold text-neutral-900">{fund.name}</h3>}
              {hasText(fund.description) && <p className="mt-2 leading-relaxed text-neutral-700">{fund.description.trim()}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function MailCard({ mail }) {
  const [copyStatus, setCopyStatus] = useState('');
  const payableTo = hasText(mail.payableTo) ? mail.payableTo.trim() : '';
  const address = Array.isArray(mail.address)
    ? mail.address.filter((line) => typeof line === 'string' && line.trim())
    : [];
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address.join('\n'));
      setCopyStatus('Copied!');
    } catch {
      setCopyStatus('Unable to copy the address. Please select it and copy it manually.');
    }
  };

  if (!payableTo && !address.length) return null;
  return (
    <GivingCard icon="mail" title="Mail a check">
      {payableTo && <p className="leading-relaxed text-neutral-700">Make checks payable to <strong>{payableTo}</strong>.</p>}
      {address.length > 0 && (
        <>
          <address className="mt-3 not-italic leading-relaxed text-neutral-700">
            {address.map((line, index) => <span className="block" key={`${line}-${index}`}>{line.trim()}</span>)}
          </address>
          <button
            className={`${secondaryLinkClasses} mt-4 min-h-10 px-4 py-2 text-sm`}
            onClick={copyAddress}
            type="button"
          >
            Copy address
          </button>
          <p aria-live="polite" className="mt-2 min-h-6 text-sm text-neutral-700">{copyStatus}</p>
        </>
      )}
    </GivingCard>
  );
}

function GivingCard({ children, icon, title }) {
  return (
    <li className="rounded-2xl border border-neutral-300 bg-neutral-100 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <GivingIcon type={icon} />
        <h3 className="text-lg font-bold text-neutral-900">{title}</h3>
      </div>
      <div className="mt-4 leading-relaxed text-neutral-700">{children}</div>
    </li>
  );
}

function TextGivingCard({ textToGive }) {
  const number = getPhoneNumber(textToGive.number);
  const keyword = typeof textToGive.keyword === 'string' ? textToGive.keyword.trim() : '';
  if (!number || !keyword) return null;
  return (
    <GivingCard icon="text" title="Text to give">
      <p>
        Text <strong>{keyword}</strong> to{' '}
        <a className={inlineLinkClasses} href={`sms:${number}?body=${encodeURIComponent(keyword)}`}>
          <strong>{textToGive.number}</strong>
        </a>.
      </p>
    </GivingCard>
  );
}

function OptionalTextCard({ icon, text, title }) {
  if (typeof text !== 'string' || !text.trim()) return null;
  return <GivingCard icon={icon} title={title}>{text}</GivingCard>;
}

function AssetsCard({ assets }) {
  const description = typeof assets.description === 'string' ? assets.description.trim() : '';
  const email = getEmailAddress(assets.contactEmail);
  if (!description && !email) return null;
  return (
    <GivingCard icon="assets" title="Stock and other assets">
      {description && <p>{description}</p>}
      {email && (
        <p className={description ? 'mt-3' : ''}>
          <a className={inlineLinkClasses} href={`mailto:${email}`}>{email}</a>
        </p>
      )}
    </GivingCard>
  );
}

export function OtherWaysSection({ otherWays }) {
  if (!otherWays) return null;
  const textGiving = otherWays.textToGive || {};
  const mail = otherWays.mail || {};
  const mailAddress = Array.isArray(mail.address)
    ? mail.address.filter((line) => typeof line === 'string' && line.trim())
    : [];
  const assets = otherWays.assets || {};
  const hasPayee = hasText(mail.payableTo);
  const cards = [
    getPhoneNumber(textGiving.number) && hasText(textGiving.keyword)
      ? <TextGivingCard key="text" textToGive={textGiving} />
      : null,
    hasPayee || mailAddress.length ? <MailCard key="mail" mail={mail} /> : null,
    hasText(otherWays.inPerson)
      ? <OptionalTextCard icon="person" key="in-person" text={otherWays.inPerson} title="In person" />
      : null,
    hasText(otherWays.recurring)
      ? <OptionalTextCard icon="recurring" key="recurring" text={otherWays.recurring} title="Recurring giving" />
      : null,
    hasText(assets.description) || getEmailAddress(assets.contactEmail)
      ? <AssetsCard assets={assets} key="assets" />
      : null,
    hasText(otherWays.matching)
      ? <OptionalTextCard icon="matching" key="matching" text={otherWays.matching} title="Workplace matching" />
      : null,
  ].filter(Boolean);
  if (!cards.length) return null;

  return (
    <section aria-labelledby="giving-other-ways-heading" className="bg-neutral-100">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl" id="giving-other-ways-heading">
          Other ways to give
        </h2>
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards}
        </ul>
      </div>
    </section>
  );
}

export function TransparencySection({ transparency }) {
  if (!transparency) return null;
  const taxStatement = typeof transparency.taxStatement === 'string' ? transparency.taxStatement.trim() : '';
  const ein = typeof transparency.ein === 'string' ? transparency.ein.trim() : '';
  const receipts = typeof transparency.receipts === 'string' ? transparency.receipts.trim() : '';
  const reportUrl = getHttpsUrl(transparency.reportUrl);
  const reportLabel = typeof transparency.reportLabel === 'string' ? transparency.reportLabel.trim() : '';
  if (!taxStatement && !ein && !receipts && !(reportUrl && reportLabel)) return null;

  return (
    <section aria-labelledby="giving-transparency-heading" className="bg-neutral-200">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl" id="giving-transparency-heading">
            Transparency and trust
          </h2>
          {taxStatement && <p className="mt-4 leading-relaxed text-neutral-800">{taxStatement}</p>}
          {ein && (
            <p className="mt-4 text-neutral-800">
              <span className="font-bold">EIN:</span> {ein}
            </p>
          )}
          {receipts && <p className="mt-4 leading-relaxed text-neutral-800">{receipts}</p>}
          {reportUrl && reportLabel && (
            <p className="mt-4">
              <a className={`${inlineLinkClasses} inline-flex items-center gap-2`} href={reportUrl} rel="noopener noreferrer" target="_blank">
                {reportLabel}
                <ExternalIcon />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ faq }) {
  const questions = Array.isArray(faq)
    ? faq.filter((item) => hasText(item?.question) && hasText(item?.answer))
    : [];
  if (!questions.length) return null;
  return (
    <section aria-labelledby="giving-faq-heading" className="bg-neutral-100">
      <AccordionBlock
        block={{ heading: 'Frequently asked questions', items: questions }}
        id="giving-faq"
      />
    </section>
  );
}

export function QuestionsSection({ contact }) {
  const name = typeof contact?.name === 'string' ? contact.name.trim() : '';
  const email = getEmailAddress(contact?.email);
  const phone = getPhoneNumber(contact?.phone);

  return (
    <section className="bg-primary-100 px-5 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto flex max-w-5xl flex-col gap-5 rounded-3xl border border-primary-200 bg-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-9">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">Questions?</h2>
          {name && <p className="mt-2 font-medium text-neutral-800">{name}</p>}
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            {email && <a className={inlineLinkClasses} href={`mailto:${email}`}>{email}</a>}
            {phone && <a className={inlineLinkClasses} href={`tel:${phone}`}>{contact.phone}</a>}
          </div>
        </div>
        <Link className={secondaryLinkClasses} to="/contact">Visit our contact page</Link>
      </div>
    </section>
  );
}
