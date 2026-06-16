import React, { useState, useEffect } from 'react';
import KanbanBoard from './KanbanBoard';

interface ViewEngineProps {
  actionId: string;
}

export default function OdooViewEngine({ actionId }: ViewEngineProps) {
  const [viewConfig, setViewConfig] = useState<any>(null);
  const [currentMode, setCurrentMode] = useState<'list' | 'kanban'>('kanban');

  useEffect(() => {
    // In Phase 3, we mock fetching the UI Action from Backend
    fetch(`http://localhost:3000/api/ui/action/${actionId}`)
      .then(res => res.json())
      .then(data => setViewConfig(data))
      .catch(err => {
        // Fallback mock data if backend is not running
        setViewConfig({
          action_id: actionId,
          name: 'Dynamic Odoo Views',
          views: { list: { type: 'tree' }, kanban: { type: 'kanban' } }
        });
      });
  }, [actionId]);

  if (!viewConfig) return <div className="p-8 text-center text-gray-500">Loading UI Architecture...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[600px] flex flex-col">
      {/* Top Control Panel (Odoo Style) */}
      <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">{viewConfig.name}</h2>
          <div className="text-sm text-gray-500 mt-1">
            <span className="bg-white border border-gray-300 rounded px-2 py-1 mr-2 cursor-pointer hover:bg-gray-100">Filters ▾</span>
            <span className="bg-white border border-gray-300 rounded px-2 py-1 cursor-pointer hover:bg-gray-100">Group By ▾</span>
          </div>
        </div>
        <div className="flex gap-2">
          {/* View Switchers */}
          <button 
            onClick={() => setCurrentMode('list')}
            className={`p-2 rounded ${currentMode === 'list' ? 'bg-blue-100 text-blue-700' : 'bg-white text-gray-500 border border-gray-300 hover:bg-gray-50'}`}
          >
            ☰ List
          </button>
          <button 
            onClick={() => setCurrentMode('kanban')}
            className={`p-2 rounded ${currentMode === 'kanban' ? 'bg-blue-100 text-blue-700' : 'bg-white text-gray-500 border border-gray-300 hover:bg-gray-50'}`}
          >
            ☷ Kanban
          </button>
        </div>
      </div>

      {/* Dynamic Render Area */}
      <div className="flex-1 p-6 bg-gray-50/50">
        {currentMode === 'kanban' ? (
          <KanbanBoard arch={viewConfig.views?.kanban?.arch} />
        ) : (
          <div className="text-center py-10 text-gray-500">
            List View (Tree) will be rendered here parsing: 
            <code className="block mt-4 text-xs bg-gray-100 p-4 rounded text-left">
              {viewConfig.views?.list?.arch || '<tree>...</tree>'}
            </code>
          </div>
        )}
      </div>
    </div>
  );
}
