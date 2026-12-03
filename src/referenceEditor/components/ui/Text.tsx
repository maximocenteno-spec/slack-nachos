import type { CSSProperties, ElementType, ReactNode } from 'react';

/**
 * The type scale from the Edit spec §4, exposed as one presentational
 * component. Each variant maps to a `.sdc-text-*` class in `typography.css`;
 * pick the semantic element with `as` (defaults to a sensible tag per variant).
 */
export type TextVariant =
  | 'page-title'
  | 'section-title'
  | 'body'
  | 'body-strong'
  | 'supporting'
  | 'label'
  | 'overline'
  | 'micro';

export interface TextProps {
  variant?: TextVariant;
  /** Override the rendered element (defaults to a tag suited to the variant). */
  as?: ElementType;
  children: ReactNode;
  className?: string;
  id?: string;
  style?: CSSProperties;
  title?: string;
}

const DEFAULT_TAG: Record<TextVariant, ElementType> = {
  'page-title': 'h1',
  'section-title': 'h2',
  body: 'p',
  'body-strong': 'p',
  supporting: 'p',
  label: 'span',
  overline: 'span',
  micro: 'span',
};

export function Text({
  variant = 'body',
  as,
  children,
  className,
  id,
  style,
  title,
}: TextProps) {
  const Tag = as ?? DEFAULT_TAG[variant];
  const classes = ['sdc-text', `sdc-text-${variant}`, className].filter(Boolean).join(' ');
  return (
    <Tag id={id} className={classes} style={style} title={title}>
      {children}
    </Tag>
  );
}
