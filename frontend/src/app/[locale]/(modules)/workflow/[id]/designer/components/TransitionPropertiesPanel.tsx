'use client';

import React from 'react';
import { Input, Select, Tabs, Button, Card, Dropdown, Collapse } from 'antd';
import {
  DeleteOutlined,
  PlusOutlined,
  MoreOutlined,
  LayoutOutlined,
  EditOutlined,
  RightOutlined,
  CheckCircleOutlined,
  RightCircleOutlined,
} from '@ant-design/icons';
import { ConditionGroup } from './RuleEditors';

interface TransitionPropertiesPanelProps {
  selectedElement: any;
  setSelectedElement: (el: any) => void;
  nodes: any[];
  edges: any[];
  updateEdgeData: (edgeId: string, key: string, value: any) => void;
  handleFromStatusesChange: (edgeId: string, newSources: string[]) => void;
  handleDeleteRule: (key: 'conditions' | 'validators' | 'postFunctions', idx: number) => void;
  handleDeleteElement: () => void;
  setAddRuleTarget: (target: any) => void;
  setIsAddRuleModalOpen: (open: boolean) => void;
  setSelectedRuleCategory: (cat: string) => void;
  setEditingRule: (rule: any) => void;
  setIsEditRuleModalOpen: (open: boolean) => void;
  editRuleForm: any;
}

export const TransitionPropertiesPanel: React.FC<TransitionPropertiesPanelProps> = ({
  selectedElement,
  setSelectedElement,
  nodes,
  edges,
  updateEdgeData,
  handleFromStatusesChange,
  handleDeleteRule,
  handleDeleteElement,
  setAddRuleTarget,
  setIsAddRuleModalOpen,
  setSelectedRuleCategory,
  setEditingRule,
  setIsEditRuleModalOpen,
  editRuleForm,
}) => {
  return (
                <>
                  <div className="p-5 flex-1 overflow-y-auto pb-20">
                    <div className="mb-6">
                      <div className="text-[11px] font-bold text-gray-500 mb-1 uppercase tracking-wider">Transition</div>
                      <div className="text-xs text-gray-500 mb-4 leading-relaxed">
                        Transitions connect statuses as actions that move work through your flow.
                      </div>
                      
                      <div>
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">Name</label>
                        <input 
                          className="w-full border-none bg-gray-100 p-2 text-sm rounded font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
                          value={selectedElement.label || ''} 
                          placeholder="e.g. Any status moving to 'Done'"
                          onChange={(e) => updateEdgeData(selectedElement.id, 'label', e.target.value)}
                        />
                      </div>

                      <div className="mt-4">
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">Path</label>
                        <div className="flex flex-col gap-2 p-3 bg-gray-50 border rounded-md">
                          <div>
                            <div className="text-[10px] text-gray-500 mb-1">From statuses (Shared)</div>
                            <Select 
                              mode="multiple" 
                              className="w-full"
                              placeholder="Select sources"
                              value={edges.filter(e => e.target === selectedElement.target && e.label === selectedElement.label).map(e => e.source)}
                              onChange={(v) => handleFromStatusesChange(selectedElement.id, v)}
                              options={nodes.map(n => ({ label: n.data.label, value: n.id }))}
                            />
                          </div>
                          <div>
                            <div className="text-[10px] text-gray-500 mb-1">To status</div>
                            <Select 
                              className="w-full"
                              placeholder="Select target"
                              value={selectedElement.target}
                              onChange={(v) => updateEdgeData(selectedElement.id, 'target', v)}
                              options={nodes.map(n => ({ label: n.data.label, value: n.id }))}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">Screen</label>
                        <Select 
                          className="w-full"
                          value={selectedElement.data?.screenCode || selectedElement.data?.ScreenCode || 'NONE'}
                          onChange={(v) => {
                            const edgeData = selectedElement.data || {};
                            updateEdgeData(selectedElement.id, 'data', { ...edgeData, screenCode: v, ScreenCode: v });
                          }}
                          options={[
                            { value: 'NONE', label: 'None (No screen)' },
                            { value: 'CANCEL_REASON_SCREEN', label: 'Lý do hủy bỏ' },
                            { value: 'APPROVAL_COMMENT_SCREEN', label: 'Ghi chú phê duyệt' },
                            { value: 'REJECT_REASON_SCREEN', label: 'Lý do từ chối' }
                          ]}
                        />
                        <p className="text-[10px] text-gray-500 mt-1">Show a screen before the transition executes.</p>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Rules</h4>
                        <Button type="text" size="small" icon={<PlusOutlined />} className="text-gray-500 hover:text-gray-900" onClick={() => setIsAddRuleModalOpen(true)} />
                      </div>

                      <Collapse 
                        defaultActiveKey={['conditions', 'validators', 'postFunctions']} 
                        ghost 
                        expandIcon={({ isActive }) => <RightOutlined rotate={isActive ? 90 : 0} className="text-[10px] text-gray-400" />}
                        className="workflow-rules-collapse"
                        items={[
                          {
                            key: 'conditions',
                            label: (
                              <div className="flex justify-between items-center w-full pr-2">
                                <h5 className="text-[13px] font-semibold text-gray-800">Conditions</h5>
                                <Button size="small" type="link" onClick={(e) => { e.stopPropagation(); setSelectedRuleCategory('CONDITION'); setIsAddRuleModalOpen(true); }}>+ Add Condition</Button>
                              </div>
                            ),
                            children: (
                              <div>
                                <p className="text-[11px] text-gray-500 mb-2">Hide this transition when these aren't met</p>
                                {(() => {
                                  const conditionsObj = selectedElement.data?.conditions;
                                  const conditionRules = Array.isArray(conditionsObj) ? conditionsObj : (conditionsObj?.rules || []);
                                  const conditionOperator = Array.isArray(conditionsObj) ? 'AND' : (conditionsObj?.operator || 'AND');
                                  
                                  if (conditionRules.length === 0) {
                                    return <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No conditions.</div>;
                                  }

                                  return (
                                    <ConditionGroup 
                                      value={{ operator: conditionOperator, rules: conditionRules }}
                                      onChange={(newVal) => {
                                        const edgeData = selectedElement.data || {};
                                        updateEdgeData(selectedElement.id, 'data', { ...edgeData, conditions: newVal });
                                        setSelectedElement({ ...selectedElement, data: { ...edgeData, conditions: newVal } });
                                      }}
                                      onEdit={(script, onSave) => {
                                        setEditingRule({ script, onSave });
                                        editRuleForm.setFieldsValue(
                                          script.ScriptCode === 'ASSIGN_TO_FIELD' || script.ScriptCode === 'APPROVAL_TRANSITION' 
                                            ? script.Params 
                                            : { rawJson: JSON.stringify(script.Params || {}, null, 2) }
                                        );
                                        setIsEditRuleModalOpen(true); 
                                      }}
                                      onDelete={() => {
                                        const edgeData = selectedElement.data || {};
                                        updateEdgeData(selectedElement.id, 'data', { ...edgeData, conditions: { operator: conditionOperator, rules: [] } });
                                        setSelectedElement({ ...selectedElement, data: { ...edgeData, conditions: { operator: conditionOperator, rules: [] } } });
                                      }}
                                      onAddRuleClick={(onTargetSelected) => {
                                        setSelectedRuleCategory('CONDITION');
                                        setAddRuleTarget(() => onTargetSelected);
                                        setIsAddRuleModalOpen(true);
                                      }}
                                    />
                                  );
                                })()}
                              </div>
                            )
                          },
                          {
                            key: 'validators',
                            label: (
                              <div className="flex justify-between items-center w-full pr-2">
                                <h5 className="text-[13px] font-semibold text-gray-800">Validators</h5>
                                <Button size="small" type="link" onClick={(e) => { e.stopPropagation(); setSelectedRuleCategory('VALIDATOR'); setIsAddRuleModalOpen(true); }}>+ Add Validator</Button>
                              </div>
                            ),
                            children: (
                              <div>
                                <p className="text-[11px] text-gray-500 mb-2">Validate details before moving the issue</p>
                                <div className="space-y-2">
                                  {(selectedElement.data?.validators || []).map((script: any, idx: number) => (
                                    <div key={idx} className="border rounded-md overflow-hidden bg-white shadow-sm hover:shadow transition-shadow flex items-center justify-between pr-2">
                                      <div className="p-3 flex gap-3 items-start hover:bg-gray-50 cursor-pointer flex-1 min-w-0">
                                        <div className="w-6 h-6 bg-[#e3fcef] text-[#006644] rounded-full flex items-center justify-center text-[12px] shrink-0"><CheckCircleOutlined /></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="text-[13px] font-semibold text-gray-800 leading-tight mb-1 break-words">{script.ScriptName || script.ScriptCode || script.type || 'Unnamed Validator'}</div>
                                          <div className="text-[11px] text-gray-500 break-words">{script.Description}</div>
                                          {script.Params && Object.keys(script.Params).length > 0 && (
                                            <div className="mt-1 p-1.5 bg-gray-100 rounded border font-mono text-[10px] text-gray-600 break-words">
                                              {JSON.stringify(script.Params)}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex flex-col items-center justify-center shrink-0 border-l pl-2 ml-1 gap-1 py-1">
                                        <Dropdown menu={{
                                          items: [
                                            { key: 'edit', label: 'Edit rule', icon: <EditOutlined />, onClick: (e) => {
                                              e.domEvent.stopPropagation();
                                              setEditingRule({
                                                script,
                                                onSave: (updated: any) => {
                                                  const currentArray = selectedElement.data.validators || [];
                                                  const updatedArray = [...currentArray];
                                                  updatedArray[idx] = updated;
                                                  const edgeData = selectedElement.data || {};
                                                  updateEdgeData(selectedElement.id, 'data', { ...edgeData, validators: updatedArray });
                                                  setSelectedElement({ ...selectedElement, data: { ...edgeData, validators: updatedArray } });
                                                }
                                              }); 
                                              editRuleForm.setFieldsValue(
                                                script.ScriptCode === 'ASSIGN_TO_FIELD' || script.ScriptCode === 'APPROVAL_TRANSITION' 
                                                  ? script.Params 
                                                  : script.ScriptCode === 'NOTIFICATION_EVENT' || script.ScriptCode === 'FIRE_EVENT'
                                                  ? { EventCode: script.Params?.EventCode || script.Params?.eventCode || script.Params?.eventName }
                                                  : { rawJson: JSON.stringify(script.Params || {}, null, 2) }
                                              );
                                              setIsEditRuleModalOpen(true); 
                                            } },
                                            { key: 'delete', label: 'Delete rule', danger: true, icon: <DeleteOutlined />, onClick: (e) => { e.domEvent.stopPropagation(); handleDeleteRule('validators', idx); } }
                                          ]
                                        }} trigger={['click']} placement="bottomRight">
                                          <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-500 hover:bg-gray-200" onClick={(e) => e.stopPropagation()} />
                                        </Dropdown>
                                      </div>
                                    </div>
                                  ))}
                                  {!(selectedElement.data?.validators?.length) && <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No validators.</div>}
                                </div>
                              </div>
                            )
                          },
                          {
                            key: 'postFunctions',
                            label: (
                              <div className="flex justify-between items-center w-full pr-2">
                                <h5 className="text-[13px] font-semibold text-gray-800">Post-functions</h5>
                                <Button size="small" type="link" onClick={(e) => { e.stopPropagation(); setSelectedRuleCategory('POST_FUNCTION'); setIsAddRuleModalOpen(true); }}>+ Add Post-function</Button>
                              </div>
                            ),
                            children: (
                              <div>
                                <p className="text-[11px] text-gray-500 mb-2">Perform actions and move issue to next status</p>
                                <div className="space-y-2">
                                  {(selectedElement.data?.postFunctions || []).map((script: any, idx: number) => (
                                    <div key={idx} className="border rounded-md overflow-hidden bg-white shadow-sm hover:shadow transition-shadow flex items-center justify-between pr-2">
                                      <div className="p-3 flex gap-3 items-start hover:bg-gray-50 cursor-pointer flex-1 min-w-0">
                                        <div className="w-6 h-6 bg-[#deebff] text-[#0747a6] rounded-full flex items-center justify-center text-[12px] shrink-0"><RightCircleOutlined /></div>
                                        <div className="flex-1 min-w-0">
                                          <div className="text-[13px] font-semibold text-gray-800 leading-tight mb-1 break-words">{script.ScriptName || script.ScriptCode || script.type || 'Unnamed Post-function'}</div>
                                          <div className="text-[11px] text-gray-500 break-words">
                                            {script.Description}
                                            {script.Params?.ApprovalTreeTypeCode && ` (Tree: ${script.Params.ApprovalTreeTypeCode})`}
                                          </div>
                                          {script.Params && Object.keys(script.Params).length > 0 && (
                                            <div className="mt-1 p-1.5 bg-gray-100 rounded border font-mono text-[10px] text-gray-600 break-words">
                                              {JSON.stringify(script.Params)}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex flex-col items-center justify-center shrink-0 border-l pl-2 ml-1 gap-1 py-1">
                                        <Dropdown menu={{
                                          items: [
                                            { key: 'edit', label: 'Edit rule', icon: <EditOutlined />, onClick: (e) => {
                                              e.domEvent.stopPropagation();
                                              setEditingRule({
                                                script,
                                                onSave: (updated: any) => {
                                                  const currentArray = selectedElement.data.postFunctions || [];
                                                  const updatedArray = [...currentArray];
                                                  updatedArray[idx] = updated;
                                                  const edgeData = selectedElement.data || {};
                                                  updateEdgeData(selectedElement.id, 'data', { ...edgeData, postFunctions: updatedArray });
                                                  setSelectedElement({ ...selectedElement, data: { ...edgeData, postFunctions: updatedArray } });
                                                }
                                              }); 
                                              editRuleForm.setFieldsValue(
                                                script.ScriptCode === 'ASSIGN_TO_FIELD' || script.ScriptCode === 'APPROVAL_TRANSITION' 
                                                  ? script.Params 
                                                  : { rawJson: JSON.stringify(script.Params || {}, null, 2) }
                                              );
                                              setIsEditRuleModalOpen(true); 
                                            } },
                                            { key: 'delete', label: 'Delete rule', danger: true, icon: <DeleteOutlined />, onClick: (e) => { e.domEvent.stopPropagation(); handleDeleteRule('postFunctions', idx); } }
                                          ]
                                        }} trigger={['click']} placement="bottomRight">
                                          <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-500 hover:bg-gray-200" onClick={(e) => e.stopPropagation()} />
                                        </Dropdown>
                                      </div>
                                    </div>
                                  ))}
                                  {!(selectedElement.data?.postFunctions?.length) && <div className="text-[11px] text-gray-400 italic p-2 bg-gray-50 rounded border border-dashed">No post-functions.</div>}
                                </div>
                              </div>
                            )
                          }
                        ]}
                      />
                    </div>
                  </div>
                  
                  {/* Fixed Footer Buttons */}
                  <div className="absolute bottom-0 left-0 right-0 bg-white border-t p-3 flex justify-between items-center shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <Button danger type="text" size="small" onClick={handleDeleteElement} className="font-semibold text-xs">Delete transition</Button>
                    <Button size="small" className="font-semibold text-xs" onClick={() => alert('Mở popup Properties')}>Properties</Button>
                  </div>
                </>
  );
};