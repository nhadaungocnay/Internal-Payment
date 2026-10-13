'use client';

import React from 'react';
import { Tag } from 'antd';
import { RightCircleOutlined } from '@ant-design/icons';

export const TextViewMode: React.FC<{ nodes: any[]; edges: any[] }> = ({ nodes, edges }) => {
  return (
          <div className="p-6 overflow-auto h-full">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b bg-gray-50 text-gray-600 uppercase tracking-wider text-[11px]">
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold">Category</th>
                  <th className="p-3 font-bold">Transitions</th>
                </tr>
              </thead>
              <tbody>
                {nodes.map(node => (
                  <tr key={node.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-semibold text-gray-800">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: node.style?.color }}></span>
                        {node.data.label}
                        {node.data.allowGlobal && <span className="bg-purple-100 text-purple-700 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ml-2">Global</span>}
                      </div>
                    </td>
                    <td className="p-3 text-gray-500 text-xs">
                      {node.data.category === 'TO_DO' ? 'To Do' : node.data.category === 'DONE' ? 'Done' : 'In Progress'}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1.5">
                        {edges.filter(e => e.source === node.id).map(edge => {
                          const targetNode = nodes.find(n => n.id === edge.target);
                          return (
                            <div key={edge.id} className="flex items-center gap-2 text-xs">
                              <span className="bg-gray-100 px-2 py-1 rounded text-gray-700 font-medium">{edge.label || 'Any action'}</span>
                              <span className="text-gray-400">→</span>
                              <span className="font-semibold text-gray-600">{targetNode?.data?.label}</span>
                            </div>
                          );
                        })}
                        {edges.filter(e => e.source === node.id).length === 0 && (
                          <span className="text-gray-400 italic text-[11px]">No outgoing transitions</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
  );
};