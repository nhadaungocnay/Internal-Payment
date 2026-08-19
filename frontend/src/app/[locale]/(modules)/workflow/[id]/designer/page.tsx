'use client';

import dynamic from 'next/dynamic';
import React from 'react';

// Next.js App Router might crash when SSRing React Flow / React Resizable Panels with 'require is not defined'
// We disable SSR for the designer canvas completely to fix this runtime issue.
const DesignerClient = dynamic(() => import('./DesignerClient'), { ssr: false });

export default function WorkflowDesignerPage({ params }: { params: any }) {
  const resolvedParams: any = React.use(params);
  return <DesignerClient workflowId={resolvedParams.id} />;
}
