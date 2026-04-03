import React from 'react';

export interface AIHiddenProps {
  children: React.ReactNode;
  as?: keyof JSX.IntrinsicElements;
}

export function AIHidden({ children, as: Tag = 'div' }: AIHiddenProps) {
  return <Tag data-ai-hidden="">{children}</Tag>;
}
