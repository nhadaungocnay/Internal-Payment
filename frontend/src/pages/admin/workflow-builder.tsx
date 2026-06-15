import React from 'react';
import { VisualWorkflowBuilder } from '../../components/VisualWorkflowBuilder';

export default function WorkflowBuilderPage() {
  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col font-sans">
      <header className="bg-[#1e293b]/80 backdrop-blur-lg text-white p-4 border-b border-slate-700/50 shadow-lg z-30 sticky top-0 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 tracking-wide">Hệ thống Thanh toán Nội bộ</h1>
          <p className="text-xs text-slate-400 font-medium mt-1">MODULE 2: VISUAL WORKFLOW BUILDER</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold tracking-widest flex items-center">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse mr-2"></span>
            LIVE
          </div>
        </div>
      </header>
      <main className="flex-1 overflow-hidden relative">
        {/* Glow Effects */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[128px] pointer-events-none"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[128px] pointer-events-none"></div>
        
        <VisualWorkflowBuilder />
      </main>
    </div>
  );
}
