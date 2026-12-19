import { useRef } from 'react';

export default function TabList({ activeIndex, onChange, tabs }) {
  const tabRefs = useRef([]);

  const handleKeyDown = (event, index) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    onChange(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div aria-label="Contact form type" className="flex border-b border-neutral-300" role="tablist">
      {tabs.map((tab, index) => (
        <button
          aria-controls={tab.panelId}
          aria-selected={activeIndex === index}
          className={`min-h-14 flex-1 border-b-2 px-3 py-3 text-center font-medium focus-visible:outline-offset-2 sm:px-5 ${
            activeIndex === index
              ? 'border-primary-800 text-primary-900'
              : 'border-transparent text-neutral-700 hover:text-primary-900'
          }`}
          id={tab.id}
          key={tab.id}
          onClick={() => onChange(index)}
          onKeyDown={(event) => handleKeyDown(event, index)}
          ref={(element) => { tabRefs.current[index] = element; }}
          role="tab"
          tabIndex={activeIndex === index ? 0 : -1}
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
