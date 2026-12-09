import { Fragment } from 'react';

/**
 * Safely renders a tiny subset of Markdown: `**bold**` and line breaks.
 * Everything is rendered as React text nodes — never as raw HTML.
 */
export function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  return (
    <>
      {lines.map((line, li) => (
        <Fragment key={li}>
          {li > 0 && <br />}
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, pi) =>
            part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
              <strong key={pi} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            ) : (
              <Fragment key={pi}>{part}</Fragment>
            ),
          )}
        </Fragment>
      ))}
    </>
  );
}
