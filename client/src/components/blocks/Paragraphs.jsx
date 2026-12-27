function safeHref(href) {
  if (
    typeof href !== 'string' || !href || href.trim() !== href
    || /[\\\u0000-\u001f\u007f]/.test(href)
  ) return false;
  if (href.startsWith('/')) {
    return !href.startsWith('//');
  }
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function renderParagraph(paragraph, key) {
  if (typeof paragraph === 'string') return <p key={key}>{paragraph}</p>;
  if (
    !paragraph || paragraph.type !== 'paragraph' || !Array.isArray(paragraph.children)
    || Object.keys(paragraph).some((name) => !['type', 'children'].includes(name))
  ) {
    return null;
  }
  return (
    <p key={key}>
      {paragraph.children.map((node, index) => {
        if (
          !node || typeof node.text !== 'string'
          || Object.keys(node).some((name) => !['text', 'bold', 'italic', 'href'].includes(name))
        ) return null;
        let content = node.text;
        if (node.bold === true) content = <strong>{content}</strong>;
        if (node.italic === true) content = <em>{content}</em>;
        if (safeHref(node.href)) {
          content = <a className="underline underline-offset-2" href={node.href}>{content}</a>;
        }
        return <span key={index}>{content}</span>;
      })}
    </p>
  );
}

export default function Paragraphs({ paragraphs }) {
  if (!Array.isArray(paragraphs)) return null;
  return paragraphs.map((paragraph, index) => renderParagraph(paragraph, index));
}
