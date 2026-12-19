import { useEffect } from 'react';
import { useGivingConfig } from '../../hooks/useGivingConfig.jsx';
import { getHttpsUrl } from '../../utils/giving.js';
import Footer from '../Footer.jsx';
import Navbar from '../Navbar.jsx';
import {
  FaqSection,
  FundsSection,
  OtherWaysSection,
  PrimaryGivingPanel,
  QuestionsSection,
  ScriptureSection,
  TransparencySection,
} from './GivingSections.jsx';

function GivingLoadingState() {
  return <p aria-live="polite" className="px-6 py-24 text-center text-lg text-neutral-700">Loading giving information…</p>;
}

function GivingErrorState({ error, onRetry }) {
  return (
    <div className="mx-auto flex min-h-96 max-w-3xl flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="text-4xl font-bold text-neutral-900">Unable to load giving information</h1>
      <p className="mt-4 text-lg text-neutral-700">{error}</p>
      <button
        className="mt-7 min-h-12 rounded-full bg-primary-900 px-6 py-3 font-bold text-neutral-100 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-700"
        onClick={onRetry}
        type="button"
      >
        Try again
      </button>
    </div>
  );
}

export default function GivingPage() {
  const { config: giving, error, loading, retry } = useGivingConfig();

  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const createdDescription = !description;
    const previousDescription = description?.content;
    const metaDescription = description || document.createElement('meta');
    if (createdDescription) {
      metaDescription.name = 'description';
      document.head.append(metaDescription);
    }

    document.title = 'Give | Trinity Chapel';
    metaDescription.content = typeof giving?.intro === 'string' ? giving.intro.trim() : '';

    return () => {
      document.title = previousTitle;
      if (createdDescription) metaDescription.remove();
      else metaDescription.content = previousDescription;
    };
  }, [giving]);

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar />
      <main>
        {loading && <GivingLoadingState />}
        {!loading && error && (
          <GivingErrorState error={error.message} onRetry={retry} />
        )}
        {!loading && giving && (
          <>
            <header className="bg-primary-100 px-5 py-14 sm:px-8 sm:py-20">
              <div className="mx-auto max-w-4xl text-center">
                <h1 className="text-4xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl">
                  {typeof giving.headline === 'string' && giving.headline.trim() ? giving.headline : 'Give'}
                </h1>
                {typeof giving.intro === 'string' && giving.intro.trim() && (
                  <p className="mx-auto mt-5 max-w-3xl text-lg leading-relaxed text-neutral-700 sm:text-xl">
                    {giving.intro.trim()}
                  </p>
                )}
              </div>
            </header>
            {getHttpsUrl(giving.givingUrl) && (
              <div className="bg-neutral-100 px-5 py-10 sm:px-8 sm:py-14">
                <PrimaryGivingPanel giving={giving} />
              </div>
            )}
            <ScriptureSection scripture={giving.scripture} />
            <FundsSection funds={giving.funds} />
            <OtherWaysSection otherWays={giving.otherWays} />
            <TransparencySection transparency={giving.transparency} />
            <FaqSection faq={giving.faq} />
            <QuestionsSection contact={giving.contact} />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
