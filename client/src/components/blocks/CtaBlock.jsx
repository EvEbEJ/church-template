import { ScrollLink } from '../../ScrollNavigation.jsx';

export default function CtaBlock({ block, id, variant }) {
  const dark = variant === 'visual';

  return (
    <div className={`px-6 py-14 text-center sm:px-8 sm:py-20 ${dark ? 'bg-primary-900 text-neutral-100' : 'bg-primary-100 text-neutral-900'}`}>
      <div className="mx-auto max-w-3xl">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl" id={`${id}-heading`}>{block.heading}</h2>
        <p className={`mx-auto mt-4 max-w-2xl text-lg leading-relaxed ${dark ? 'text-primary-100' : 'text-neutral-700'}`}>
          {block.text}
        </p>
        {block.buttons?.length > 0 && (
          <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
            {block.buttons.slice(0, 2).map((button, index) => (
              <ButtonLink
                className={`inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 font-medium transition ${
                  dark
                    ? index === 0
                      ? 'bg-neutral-100 text-primary-900 hover:bg-primary-100'
                      : 'border border-neutral-100 text-neutral-100 hover:bg-neutral-100 hover:text-primary-900'
                    : index === 0
                      ? 'bg-primary-900 text-neutral-100 hover:bg-primary-800'
                      : 'border border-primary-900 text-primary-900 hover:bg-primary-200'
                }`}
                href={button.href}
                key={button.label}
                section={button.section}
              >
                {button.label}
              </ButtonLink>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ButtonLink({ children, href, section, ...props }) {
  if (section) {
    return <ScrollLink target={section} {...props}>{children}</ScrollLink>;
  }
  return <a href={href} {...props}>{children}</a>;
}
