import AccordionBlock from './AccordionBlock.jsx';
import CalloutBlock from './CalloutBlock.jsx';
import CardGridBlock from './CardGridBlock.jsx';
import CtaBlock from './CtaBlock.jsx';
import ImageTextBlock from './ImageTextBlock.jsx';
import QuoteBlock from './QuoteBlock.jsx';
import RichTextBlock from './RichTextBlock.jsx';
import StepsBlock from './StepsBlock.jsx';

const blockComponents = {
  richText: RichTextBlock,
  imageText: ImageTextBlock,
  cardGrid: CardGridBlock,
  accordion: AccordionBlock,
  callout: CalloutBlock,
  steps: StepsBlock,
  quote: QuoteBlock,
  cta: CtaBlock,
};

const bandClasses = ['bg-neutral-100', 'bg-neutral-200', 'bg-primary-100'];
const visualSurfaceClasses = {
  neutral: 'bg-neutral-100',
  white: 'bg-neutral-100',
  primary: 'bg-primary-100',
};

export default function BlockRenderer({ block, id, index, variant }) {
  const Block = blockComponents[block.type];

  if (!Block) {
    console.warn(`Unknown content block type: ${block.type}`);
    return null;
  }

  const heading = block.heading || block.title || block.question;
  const sectionProps = heading
    ? { 'aria-labelledby': `${id}-heading` }
    : { 'aria-label': block.type === 'quote' ? 'Quote' : 'Content block' };
  const backgroundClass = variant === 'visual'
    ? visualSurfaceClasses[block.surface] || bandClasses[index % bandClasses.length]
    : 'bg-neutral-100';

  return (
    <section
      className={backgroundClass}
      id={id}
      {...sectionProps}
    >
      <Block block={block} id={id} variant={variant} />
    </section>
  );
}
