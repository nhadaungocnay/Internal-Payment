import React from 'react';
import { RegistryManager } from '../../components/RegistryManager';

export default function RegistryPage() {
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white p-4 shadow-md">
        <h1 className="text-2xl font-bold">Quản trị Hệ thống (Admin)</h1>
        <p className="text-sm text-slate-300">Cấu hình Rule Registry & Sandbox Engine</p>
      </header>
      <main>
        <RegistryManager />
      </main>
    </div>
  );
}

RegistryPage.getLayout = (page: any) => page;
