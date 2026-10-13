'use client';

import React from 'react';

interface StatusSidebarProps {
  statusList: any[];
  onDragStart: (event: any, statusId: string) => void;
}

export const StatusSidebar: React.FC<StatusSidebarProps> = ({ statusList, onDragStart }) => {
  return (
            <div className="h-full bg-[#f4f5f7] p-4 border-r flex flex-col">
              <h3 className="font-semibold mb-4 text-xs uppercase tracking-wider text-gray-500">Danh mục Status</h3>
              <p className="text-xs text-gray-400 mb-4">Kéo thả trạng thái vào Canvas để tạo Node mới.</p>
              <div className="flex-1 overflow-y-auto space-y-2">
                {statusList.map((status: any) => (
                  <div
                    key={status.id}
                    onDragStart={(event) => onDragStart(event, status.id)}
                    draggable
                    className="p-3 bg-white border border-gray-200 rounded cursor-grab hover:border-blue-400 hover:shadow-sm transition-all text-xs font-bold text-gray-700 uppercase"
                  >
                    {status.StatusName}
                  </div>
                ))}
              </div>
            </div>
  );
};