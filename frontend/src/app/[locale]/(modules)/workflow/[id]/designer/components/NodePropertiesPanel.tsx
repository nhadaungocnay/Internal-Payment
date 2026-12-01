'use client';

import React, { useState } from 'react';
import { Input, Select, Switch, Collapse, Button } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { KeyValueEditor } from './RuleEditors';
import { inferBucket } from './SemanticStageBoard';

interface NodePropertiesPanelProps {
  onOpenCreateTransition: () => void;
  selectedElement: any;
  categories: any[];
  nodes: any[];
  edges: any[];
  updateNodeData: (nodeId: string, key: string, value: any) => void;
  onDeleteNode: (nodeId: string) => void;
}

export const NodePropertiesPanel: React.FC<NodePropertiesPanelProps> = ({
  selectedElement,
  categories,
  nodes,
  edges,
  updateNodeData,
  onOpenCreateTransition,
  onDeleteNode,
}) => {
  const [showAdvancedJson, setShowAdvancedJson] = useState(false);
  return (
                <div className="p-5 flex-1 overflow-y-auto">
                  <div className="flex justify-between items-center mb-6 pb-2 border-b">
                    <h3 className="font-semibold text-gray-800">Status Properties</h3>
                    <Button danger type="text" icon={<DeleteOutlined />} onClick={() => onDeleteNode(selectedElement.id)}></Button>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-2">Tên trạng thái</label>
                      <input 
                        className="w-full border-none bg-gray-100 p-2 text-sm rounded font-medium focus:ring-2 focus:ring-blue-500 outline-none" 
                        value={selectedElement.data.label} 
                        disabled
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-2">Category</label>
                      <Select 
                        value={selectedElement.data.category || 'IN_PROGRESS'}
                        onChange={(v) => updateNodeData(selectedElement.id, 'category', v)}
                        className="w-full"
                        options={categories.map(c => ({
                          value: c.CategoryCode,
                          label: `${c.CategoryName} (${c.CategoryCode})`
                        }))}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-2">
                        Rổ tiền 5-Bucket (Semantic Stage)
                      </label>
                      <Select
                        value={inferBucket(selectedElement)}
                        onChange={(v) => updateNodeData(selectedElement.id, 'SemanticStage', v)}
                        className="w-full"
                        options={[
                          { value: 'AVAILABLE', label: '1. Available (Khả dụng / Nháp / Từ chối)' },
                          { value: 'RESERVED', label: '2. Reserved (Giữ chỗ Request)' },
                          { value: 'PAYABLE', label: '3. Payable (Phải trả / Chờ duyệt)' },
                          { value: 'ADVANCED', label: '4. Advanced (Đã xuất tạm ứng)' },
                          { value: 'COMMITTED', label: '5. Committed (Thực chi / Đã duyệt)' },
                        ]}
                      />
                    </div>
                    
                    <div className="flex items-start justify-between p-4 border rounded shadow-sm hover:shadow transition-shadow">
                      <div className="flex-1 pr-4">
                        <div className="font-bold text-sm text-gray-800 mb-1">Global Transition</div>
                        <div className="text-[11px] text-gray-500 leading-tight">Allow issues in any status to move to this one</div>
                      </div>
                      <Switch 
                        checked={selectedElement.data.allowGlobal} 
                        onChange={(v) => updateNodeData(selectedElement.id, 'allowGlobal', v)} 
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded shadow-sm bg-blue-50 hover:shadow transition-shadow">
                      <div>
                        <div className="font-bold text-sm text-blue-800 mb-1">Cho phép chỉnh sửa</div>
                        <div className="text-[11px] text-blue-600">Mở khoá sửa chứng từ</div>
                      </div>
                      <Switch 
                        checked={selectedElement.data.editable ?? true} 
                        onChange={(v) => updateNodeData(selectedElement.id, 'editable', v)} 
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded shadow-sm bg-red-50 hover:shadow transition-shadow mt-2">
                      <div>
                        <div className="font-bold text-sm text-red-800 mb-1">Trạng thái kết thúc</div>
                        <div className="text-[11px] text-red-600">Dừng đếm thời gian (Chờ xử lý)</div>
                      </div>
                      <Switch 
                        checked={selectedElement.data.IsFinal ?? false} 
                        onChange={(v) => updateNodeData(selectedElement.id, 'IsFinal', v)} 
                      />
                    </div>

                    <div className="mt-4 mb-2">
                      <Button 
                        type="dashed" 
                        size="small" 
                        block 
                        onClick={() => setShowAdvancedJson(!showAdvancedJson)}
                        className="text-gray-500 font-medium text-xs mb-2"
                      >
                        {showAdvancedJson ? 'Ẩn Cấu hình Nâng cao' : '⚙️ Cấu hình Nâng cao (JSON)'}
                      </Button>
                      
                      {showAdvancedJson && (
                        <div>
                          <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-2">Thuộc tính mở rộng</label>
                          <KeyValueEditor 
                            value={selectedElement.data.PropertiesJSON}
                            onChange={(val) => updateNodeData(selectedElement.id, 'PropertiesJSON', val)}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2 mt-2">
                        <h4 className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Transitions</h4>
                        <Button type="text" size="small" icon={<PlusOutlined />} className="text-gray-500 hover:text-gray-900" onClick={onOpenCreateTransition} />
                      </div>
                      <div className="space-y-2">
                        {edges.filter(e => e.source === selectedElement.id).map(edge => (
                          <div key={edge.id} className="border rounded p-2 text-xs flex flex-col gap-1 shadow-sm hover:shadow-md transition bg-white">
                            <span className="font-bold text-gray-700 bg-gray-100 px-1 py-0.5 rounded self-start">{edge.label || 'Transition'}</span>
                            <div className="flex items-center text-gray-500 gap-1 mt-1">
                              <span className="bg-blue-50 text-blue-700 px-1 rounded uppercase font-semibold text-[10px]">{selectedElement.data.label}</span>
                              <span>→</span>
                              <span className="bg-green-50 text-green-700 px-1 rounded uppercase font-semibold text-[10px]">{nodes.find(n => n.id === edge.target)?.data.label}</span>
                            </div>
                          </div>
                        ))}
                        {edges.filter(e => e.target === selectedElement.id).map(edge => (
                          <div key={edge.id} className="border rounded p-2 text-xs flex flex-col gap-1 shadow-sm hover:shadow-md transition bg-gray-50">
                            <span className="font-bold text-gray-700 bg-gray-200 px-1 py-0.5 rounded self-start">{edge.label || 'Transition'}</span>
                            <div className="flex items-center text-gray-500 gap-1 mt-1">
                              <span className="bg-gray-200 text-gray-700 px-1 rounded uppercase font-semibold text-[10px]">{nodes.find(n => n.id === edge.source)?.data.label}</span>
                              <span>→</span>
                              <span className="bg-blue-50 text-blue-700 px-1 rounded uppercase font-semibold text-[10px]">{selectedElement.data.label}</span>
                            </div>
                          </div>
                        ))}
                        {edges.filter(e => e.source === selectedElement.id || e.target === selectedElement.id).length === 0 && (
                          <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No transitions connected.</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
  );
};