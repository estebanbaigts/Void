import { Fragment, type ElementType } from 'react';

/** Splits text into masked characters: .ch (mask) > .ch-i (animated). */
export function SplitChars({ text, className, as: Tag = 'span' }: { text: string; className?: string; as?: ElementType }) {
  return (
    <Tag className={className} aria-label={text}>
      {[...text].map((c, i) => (
        <span className="ch" aria-hidden="true" key={i}>
          <span className="ch-i">{c === ' ' ? ' ' : c}</span>
        </span>
      ))}
    </Tag>
  );
}

/** Splits text into words: .w (mask) > .w-i (animated). */
export function SplitWords({ text, className, as: Tag = 'span' }: { text: string; className?: string; as?: ElementType }) {
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w" aria-hidden="true">
            <span className="w-i">{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </Tag>
  );
}
