import React, { useState, useEffect } from 'react';
import KanbanBoard from './KanbanBoard';
import TreeList from './TreeList';
import FormBuilder from './FormBuilder';

interface ViewEngineProps {
  actionId: string;
  forceMode?: 'list' | 'kanban';
  customArch?: string;
  targetModel?: string;
}

export default function DynamicViewEngine({ actionId, forceMode, customArch, targetModel }: ViewEngineProps) {
  const [viewConfig, setViewConfig] = useState<any>(null);
  const [currentMode, setCurrentMode] = useState<'list' | 'kanban' | 'form'>(forceMode || 'list');
  const [selectedRecord, setSelectedRecord] = useState<any>(null); // For Form View

  useEffect(() => {
    if (customArch) {
      setViewConfig({
        action_id: actionId,
        name: 'Admin List View',
        views: { list: { type: 'tree', arch: customArch } }
      });
      return;
    }

    // In Phase 3, we mock fetching the UI Action from Backend
    fetch(`http://localhost:3000/api/ui/action/${actionId}`)
      .then(res => res.json())
      .then(data => setViewConfig(data))
      .catch(err => {
        // Fallback mock data if backend is not running
        setViewConfig({
          action_id: actionId,
          name: 'Dynamic Engine Views',
          views: { list: { type: 'tree' }, kanban: { type: 'kanban' } }
        });
      });
  }, [actionId, customArch]);

  if (!viewConfig) return <div className="p-8 text-center text-gray-500">Loading UI Architecture...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[600px] flex flex-col">
      {/* Top Control Panel (Odoo Style) */}
      <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">{viewConfig.name}</h2>
          {currentMode !== 'form' && (
            <div className="text-sm text-gray-500 mt-1 flex gap-2">
              <button 
                onClick={() => {
                  setSelectedRecord(null);
                  setCurrentMode('form');
                }}
                className="bg-blue-600 text-white rounded px-3 py-1 font-medium hover:bg-blue-700 shadow-sm"
              >
                + Tạo mới
              </button>
              <span className="bg-white border border-gray-300 rounded px-2 py-1 cursor-pointer hover:bg-gray-100">Filters ▾</span>
              <span className="bg-white border border-gray-300 rounded px-2 py-1 cursor-pointer hover:bg-gray-100">Group By ▾</span>
            </div>
          )}
        </div>
        {!forceMode && (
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
        )}
      </div>

      {/* Dynamic Render Area */}
      <div className="flex-1 p-6 bg-gray-50/50">
        {currentMode === 'form' ? (
          <FormBuilder 
            arch={viewConfig.views?.list?.arch} 
            initialData={selectedRecord} 
            targetModel={targetModel}
            onSave={(data) => {
              console.log('Saved data:', data);
              setCurrentMode(forceMode || 'list');
            }}
            onCancel={() => setCurrentMode(forceMode || 'list')}
            onDelete={(id) => {
              console.log('Deleted data id:', id);
              setCurrentMode(forceMode || 'list');
            }}
          />
        ) : currentMode === 'kanban' ? (
          <KanbanBoard arch={viewConfig.views?.kanban?.arch} />
        ) : (
          <TreeList 
            arch={viewConfig.views?.list?.arch} 
            targetModel={targetModel}
            onRowClick={(row) => {
              setSelectedRecord(row);
              setCurrentMode('form');
            }}
          />
        )}
      </div>
    </div>
  );
}
