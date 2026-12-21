'use client';

import React from 'react';
import DOMPurify from 'dompurify';

/** ttnb#488: visual HTML template editor (contentEditable), extracted from the god page. */
export function TemplateHtmlEditor({
  html,
  onInput,
}: {
  html: string;
  onInput: (html: string) => void;
}) {
  return (
    <div
      contentEditable
      suppressContentEditableWarning
      style={{
        border: '1px solid #d9d9d9',
        borderRadius: 6,
        padding: 8,
        minHeight: 220,
        maxHeight: 320,
        overflow: 'auto',
        background: '#fff',
      }}
      onInput={(e) => onInput((e.currentTarget as HTMLElement).innerHTML)}
      dangerouslySetInnerHTML={{
        __html:
          typeof window !== 'undefined' ? DOMPurify.sanitize(html || '') : '',
      }}
    />
  );
}

/** ttnb#488: compiled-template preview pane. */
export function TemplateHtmlPreview({ html }: { html: string }) {
  return (
    <div
      style={{
        border: '1px solid #e8e8e8',
        borderRadius: 4,
        padding: 8,
        maxHeight: 240,
        overflow: 'auto',
        background: '#fafafa',
      }}
      dangerouslySetInnerHTML={{
        __html:
          typeof window !== 'undefined' ? DOMPurify.sanitize(html) : html,
      }}
    />
  );
}
