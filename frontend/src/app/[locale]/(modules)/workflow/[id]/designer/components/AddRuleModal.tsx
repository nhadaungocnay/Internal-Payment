'use client';

import React from 'react';
import { Modal, Input, Button, Card, Tag } from 'antd';
import { FilterOutlined, TagOutlined, LayoutOutlined, AppstoreOutlined, PlusOutlined, RightCircleOutlined, CheckCircleOutlined } from '@ant-design/icons';

interface AddRuleModalProps {
  currentWorkflow?: any;
  open: boolean;
  onClose: () => void;
  scriptList: any[];
  ruleCategories: { type: string; label: string }[];
  selectedRuleCategory: string;
  setSelectedRuleCategory: (cat: string) => void;
  selectedDomainCategory: string;
  setSelectedDomainCategory: (cat: string) => void;
  selectedTags: string[];
  setSelectedTags: React.Dispatch<React.SetStateAction<string[]>>;
  searchRuleText: string;
  setSearchRuleText: (text: string) => void;
  handleAddRule: (script: any) => void;
}

export const AddRuleModal: React.FC<AddRuleModalProps> = ({
  open,
  onClose,
  scriptList,
  ruleCategories,
  selectedRuleCategory,
  setSelectedRuleCategory,
  selectedDomainCategory,
  setSelectedDomainCategory,
  selectedTags,
  setSelectedTags,
  searchRuleText,
  setSearchRuleText,
  currentWorkflow,
  handleAddRule,
}) => {
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'BUDGET': return 'green';
      case 'APPROVAL':
      case 'WORKFLOW': return 'blue';
      case 'PAYMENT':
      case 'PERMISSION': return 'purple';
      case 'SYSTEM':
      case 'NOTIFICATION': return 'geekblue';
      default: return 'default';
    }
  };
  return (
      <Modal
        title="Add rule to Transition"
        open={open}
        onCancel={onClose}
        footer={null}
        width={880}
        styles={{ body: { padding: 0 } }}
      >
        {(() => {
          const knownCategories = ['BUDGET', 'APPROVAL', 'PAYMENT', 'SYSTEM'];
          const otherCategories = Array.from(new Set(scriptList.map((s: any) => s.Category).filter((c: any) => c && !knownCategories.includes(c))));
          const allDomainCategories = [...knownCategories, ...otherCategories];

          const uniqueTags: string[] = Array.from(new Set(scriptList.flatMap((s: any) => {
            if (Array.isArray(s.Tags)) return s.Tags;
            if (typeof s.Tags === 'string') {
              try { return JSON.parse(s.Tags); } catch { return []; }
            }
            return [];
          }))).filter(Boolean);

          const AUTO_FINANCIAL_SCRIPTS = new Set([
            'BUDGET_HOLD',
            'BUDGET_COMMIT',
            'BUDGET_RELEASE',
            'BUDGET_CANCEL',
            'BUDGET_REMAINING_VALIDATOR',
            'BUDGET_ADJUST',
            'BUDGET_TRANSFER',
            'BUDGET_CANCEL_ADJUST',
            'MASTER_TYPE4_LOCK',
            'MASTER_TYPE1_LOCK',
            'PAYROLL_BUDGET_HOLD',
            'PAYROLL_BUDGET_COMMIT',
            'PAYROLL_BUDGET_CANCEL',
            'PAYROLL_BUDGET_VALIDATOR',
            'PAYMENT_TYPE2_HOLD',
            'PAYMENT_TYPE3_HOLD',
            'CHILD_PAYMENT_HOLD',
            'PAYMENT_BUDGET_COMMIT',
            'PAYMENT_TYPE2_CANCEL',
            'PAYMENT_TYPE3_CANCEL',
            'CHILD_PAYMENT_CANCEL',
            'PAYMENT_STANDARD_CANCEL',
            'PAYMENT_ADVANCE_CLEARING',
            'ADVANCE_REFUND_APPROVE',
          ]);

          const filteredScripts = scriptList.filter((r: any) => {
            if (AUTO_FINANCIAL_SCRIPTS.has(r.ScriptCode)) return false;
            // Rule type filter
            if (selectedRuleCategory !== 'All rules' && r.ScriptType !== selectedRuleCategory) return false;
            // Domain category filter
            if (selectedDomainCategory !== 'All categories' && r.Category !== selectedDomainCategory) return false;
            // Tags filter (AND/OR logic)
            if (selectedTags.length > 0) {
              const rTags: string[] = Array.isArray(r.Tags) ? r.Tags : typeof r.Tags === 'string' ? (() => { try { return JSON.parse(r.Tags); } catch { return []; } })() : [];
              const hasTag = selectedTags.some(t => rTags.includes(t));
              if (!hasTag) return false;
            }
            // Search text filter
            if (searchRuleText.trim()) {
              const q = searchRuleText.trim().toLowerCase();
              const rTags: string[] = Array.isArray(r.Tags) ? r.Tags : typeof r.Tags === 'string' ? (() => { try { return JSON.parse(r.Tags); } catch { return []; } })() : [];
              const matchCode = (r.ScriptCode || '').toLowerCase().includes(q);
              const matchName = (r.ScriptName || '').toLowerCase().includes(q);
              const matchDesc = (r.Description || '').toLowerCase().includes(q);
              const matchCat = (r.Category || '').toLowerCase().includes(q);
              const matchTag = rTags.some((t: string) => t.toLowerCase().includes(q));
              if (!matchCode && !matchName && !matchDesc && !matchCat && !matchTag) return false;
            }
            return true;
          });

          return (
            <div className="flex border-t h-[560px]">
              {/* Left Sidebar */}
              <div className="w-[240px] border-r bg-gray-50 p-4 flex flex-col justify-between shrink-0 overflow-y-auto">
                <div className="space-y-4">
                  {/* Section 1: Rule Types */}
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Rule Types</h4>
                    <div className="space-y-1">
                      <div 
                        className={`px-3 py-1.5 rounded cursor-pointer text-xs font-semibold flex items-center justify-between transition-colors ${selectedRuleCategory === 'All rules' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-200'}`}
                        onClick={() => setSelectedRuleCategory('All rules')}
                      >
                        <span>All rules</span>
                        <span className="text-[10px] opacity-70">({scriptList.length})</span>
                      </div>
                      {ruleCategories.map(cat => {
                        const count = scriptList.filter((s: any) => s.ScriptType === cat.type).length;
                        return (
                          <div 
                            key={cat.type}
                            className={`px-3 py-1.5 rounded cursor-pointer text-xs font-semibold flex items-center justify-between transition-colors ${selectedRuleCategory === cat.type ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-200'}`}
                            onClick={() => setSelectedRuleCategory(cat.type)}
                          >
                            <span>{cat.label}</span>
                            <span className="text-[10px] opacity-70">({count})</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 2: Domain Categories */}
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Categories</h4>
                    <div className="space-y-1">
                      <div 
                        className={`px-3 py-1.5 rounded cursor-pointer text-xs font-semibold flex items-center justify-between transition-colors ${selectedDomainCategory === 'All categories' ? 'bg-emerald-100 text-emerald-800' : 'text-gray-600 hover:bg-gray-200'}`}
                        onClick={() => setSelectedDomainCategory('All categories')}
                      >
                        <span>All categories</span>
                        <span className="text-[10px] opacity-70">({scriptList.length})</span>
                      </div>
                      {allDomainCategories.map(cat => {
                        const count = scriptList.filter((s: any) => s.Category === cat).length;
                        const icon = cat === 'BUDGET' ? '🏦' : cat === 'APPROVAL' ? '👥' : cat === 'PAYMENT' ? '💳' : cat === 'SYSTEM' ? '⚡' : '📁';
                        return (
                          <div 
                            key={cat}
                            className={`px-3 py-1.5 rounded cursor-pointer text-xs font-semibold flex items-center justify-between transition-colors ${selectedDomainCategory === cat ? 'bg-emerald-100 text-emerald-800' : 'text-gray-600 hover:bg-gray-200'}`}
                            onClick={() => setSelectedDomainCategory(cat)}
                          >
                            <span className="truncate">{icon} {cat}</span>
                            <span className="text-[10px] opacity-70">({count})</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {currentWorkflow && (
                  <div className="pt-3 border-t text-[11px] text-gray-500">
                    <div className="font-semibold text-gray-700 truncate">{currentWorkflow.WorkflowName}</div>
                    <div className="font-mono text-[10px] text-gray-400 truncate">{currentWorkflow.WorkflowCode}</div>
                  </div>
                )}
              </div>

              {/* Right Main Pane */}
              <div className="flex-1 p-4 overflow-y-auto bg-white flex flex-col">
                {/* Search & Tags Bar */}
                <div className="mb-3 space-y-2">
                  <Input.Search 
                    placeholder="Tìm theo tên, mã rule, mô tả, danh mục hoặc tag..." 
                    value={searchRuleText}
                    onChange={(e) => setSearchRuleText(e.target.value)}
                    allowClear
                  />

                  {/* Tag filter chips */}
                  {uniqueTags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1 text-xs">
                      <span className="text-gray-500 font-medium text-[11px] flex items-center gap-1"><TagOutlined /> Tags:</span>
                      {uniqueTags.map((tag: string) => {
                        const isChecked = selectedTags.includes(tag);
                        return (
                          <Tag.CheckableTag
                            key={tag}
                            checked={isChecked}
                            onChange={(checked) => {
                              if (checked) {
                                setSelectedTags([...selectedTags, tag]);
                              } else {
                                setSelectedTags(selectedTags.filter(t => t !== tag));
                              }
                            }}
                            className={`text-[11px] border cursor-pointer ${isChecked ? 'bg-blue-500 text-white' : 'bg-gray-50 text-gray-700'}`}
                          >
                            {tag}
                          </Tag.CheckableTag>
                        );
                      })}
                      {selectedTags.length > 0 && (
                        <Button 
                          type="link" 
                          size="small" 
                          className="text-[11px] p-0 h-auto text-gray-400 hover:text-red-500"
                          onClick={() => setSelectedTags([])}
                        >
                          Xoá lọc tag ({selectedTags.length})
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-gray-400 mb-2 flex justify-between items-center">
                  <span>Hiển thị {filteredScripts.length} / {scriptList.length} quy tắc</span>
                  {(selectedRuleCategory !== 'All rules' || selectedDomainCategory !== 'All categories' || selectedTags.length > 0 || searchRuleText) && (
                    <Button 
                      type="link" 
                      size="small" 
                      className="text-[11px] p-0 h-auto"
                      onClick={() => {
                        setSelectedRuleCategory('All rules');
                        setSelectedDomainCategory('All categories');
                        setSelectedTags([]);
                        setSearchRuleText('');
                      }}
                    >
                      Đặt lại bộ lọc
                    </Button>
                  )}
                </div>

                {/* Script Cards List */}
                <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
                  {filteredScripts.map((r: any) => {
                    const rTags: string[] = Array.isArray(r.Tags) ? r.Tags : typeof r.Tags === 'string' ? (() => { try { return JSON.parse(r.Tags); } catch { return []; } })() : [];
                    const isPF = r.ScriptType === 'POST_FUNCTION';
                    return (
                      <div 
                        key={r.id} 
                        className="p-3 border rounded-lg hover:border-blue-500 hover:shadow-sm cursor-pointer flex gap-3 transition-all bg-white hover:bg-blue-50/20" 
                        onClick={() => handleAddRule(r)}
                      >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isPF ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>
                          {isPF ? <RightCircleOutlined className="text-base" /> : <CheckCircleOutlined className="text-base" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-gray-800">{r.ScriptName || r.ScriptCode}</span>
                            <span className="font-mono text-[11px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">{r.ScriptCode}</span>
                          </div>
                          {r.Description && <div className="text-xs text-gray-500 mt-0.5 leading-relaxed">{r.Description}</div>}
                          
                          <div className="flex items-center gap-1.5 flex-wrap mt-2">
                            <Tag color={isPF ? 'purple' : r.ScriptType === 'CONDITION' ? 'orange' : 'blue'} className="text-[10px] m-0">
                              {r.ScriptType}
                            </Tag>
                            {r.Category && (
                              <Tag color={getCategoryColor(r.Category)} className="text-[10px] m-0 font-medium">
                                {r.Category}
                              </Tag>
                            )}
                            {rTags.map((t: string) => (
                              <Tag key={t} className="text-[10px] m-0 bg-slate-100 text-slate-700 border-slate-200">
                                {t}
                              </Tag>
                            ))}
                            {r.RecipeGroup && (
                              <Tag color="gold" className="text-[10px] m-0">
                                📦 Luồng: {r.RecipeGroup} ({r.RecipeRole || 'REQUIRED'})
                              </Tag>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {filteredScripts.length === 0 && (
                    <div className="text-center text-gray-400 py-12 text-sm">
                      Không tìm thấy quy tắc nào khớp với bộ lọc hiện tại.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

  );
};