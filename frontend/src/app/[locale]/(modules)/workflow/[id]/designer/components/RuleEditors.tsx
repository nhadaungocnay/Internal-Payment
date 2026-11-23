'use client';

import React, { useState, useEffect } from 'react';
import { Input, Button, Select, Dropdown } from 'antd';
import { DeleteOutlined, PlusOutlined, MoreOutlined, LayoutOutlined, EditOutlined } from '@ant-design/icons';

const parseKeyValueItems = (value: any): { key: string; value: string }[] => {
  try {
    const obj = typeof value === 'string' ? JSON.parse(value || '{}') : (value || {});
    return Object.keys(obj).map(k => ({ key: k, value: String(obj[k]) }));
  } catch {
    return [];
  }
};

const KeyValueEditor = ({ value, onChange }: { value: any, onChange: (val: any) => void }) => {
  const [items, setItems] = useState<{key: string, value: string}[]>(() => parseKeyValueItems(value));

  useEffect(() => {
    setItems(parseKeyValueItems(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(value)]);

  const handleChange = (newItems: {key: string, value: string}[]) => {
    setItems(newItems);
    const newObj: Record<string, any> = {};
    newItems.forEach(item => {
      if (item.key) {
        try {
          newObj[item.key] = JSON.parse(item.value); // Try to parse as JSON (boolean, number)
        } catch {
          newObj[item.key] = item.value; // Fallback to string
        }
      }
    });
    onChange(newObj);
  };

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <Input 
            size="small" 
            placeholder="Key" 
            value={item.key} 
            onChange={e => {
              const newItems = [...items];
              newItems[idx].key = e.target.value;
              handleChange(newItems);
            }} 
          />
          <Input 
            size="small" 
            placeholder="Value" 
            value={item.value} 
            onChange={e => {
              const newItems = [...items];
              newItems[idx].value = e.target.value;
              handleChange(newItems);
            }} 
          />
          <Button 
            type="text" 
            danger 
            icon={<DeleteOutlined />} 
            size="small" 
            onClick={() => {
              const newItems = items.filter((_, i) => i !== idx);
              handleChange(newItems);
            }} 
          />
        </div>
      ))}
      <Button 
        type="dashed" 
        size="small" 
        icon={<PlusOutlined />} 
        onClick={() => handleChange([...items, { key: '', value: '' }])}
        block
      >
        Add property
      </Button>
    </div>
  );
};

const ConditionGroup = ({ 
  value, 
  onChange, 
  onEdit, 
  onDelete,
  onAddRuleClick
}: { 
  value: any, 
  onChange: (val: any) => void,
  onEdit: (script: any, onSave: (v: any) => void) => void,
  onDelete: () => void,
  onAddRuleClick?: (onTargetSelected: (script: any) => void) => void
}) => {
  const operator = value?.operator || 'AND';
  const rules = value?.rules || (Array.isArray(value) ? value : []);
  
  const handleOperatorChange = (op: string) => {
    onChange({ operator: op, rules });
  };

  const handleRuleChange = (idx: number, newRule: any) => {
    const newRules = [...rules];
    newRules[idx] = newRule;
    onChange({ operator, rules: newRules });
  };

  const handleRuleDelete = (idx: number) => {
    const newRules = rules.filter((_: any, i: number) => i !== idx);
    onChange({ operator, rules: newRules });
  };

  const handleAddChildGroup = () => {
    onChange({
      operator,
      rules: [...rules, { operator: operator === 'AND' ? 'OR' : 'AND', rules: [] }]
    });
  };

  const isGroup = (script: any) => script && Array.isArray(script.rules);

  return (
    <div className="border border-gray-200 rounded-md bg-gray-50 p-3 mb-2 shadow-sm relative">
      <div className="absolute top-0 bottom-0 left-0 w-1 bg-blue-400 rounded-l-md"></div>
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-2">
          <Select 
            size="small" 
            value={operator}
            onChange={handleOperatorChange}
            options={[
              { value: 'AND', label: 'AND' },
              { value: 'OR', label: 'OR' }
            ]}
            className="w-36 text-[11px] font-bold"
          />
          <span className="text-[10px] text-gray-500 font-medium bg-gray-200 px-1.5 py-0.5 rounded">({rules.length})</span>
        </div>
        <Dropdown menu={{
          items: [
            { key: 'add-rule', label: 'Add rule to group', onClick: () => {
              if (onAddRuleClick) {
                onAddRuleClick((scriptToAdd) => {
                  onChange({ operator, rules: [...rules, scriptToAdd] });
                });
              }
            }},
            { key: 'add-child', label: 'Add child group', onClick: handleAddChildGroup },
            { key: 'delete-group', label: 'Remove rule group', danger: true, onClick: onDelete }
          ]
        }} trigger={['click']} placement="bottomRight">
          <Button size="small" icon={<MoreOutlined />} className="text-blue-600 border-blue-200 bg-blue-50" />
        </Dropdown>
      </div>
      
      <div className="space-y-2 pl-2 border-l-2 border-gray-200 ml-2">
        {rules.map((script: any, idx: number) => (
          <div key={idx}>
            {isGroup(script) ? (
              <ConditionGroup 
                value={script} 
                onChange={(v) => handleRuleChange(idx, v)}
                onEdit={onEdit}
                onDelete={() => handleRuleDelete(idx)}
                onAddRuleClick={onAddRuleClick}
              />
            ) : (
              <div className="border rounded-md overflow-hidden bg-white shadow-sm flex items-center justify-between pr-2">
                <div className="p-3 flex gap-3 items-start hover:bg-gray-50 cursor-pointer flex-1 min-w-0">
                  <div className="w-6 h-6 bg-[#172b4d] text-white rounded-[3px] flex items-center justify-center font-bold text-[10px] shrink-0"><LayoutOutlined /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-gray-800 leading-tight mb-1 break-words">{script.ScriptName || script.ScriptCode || script.type || 'Unnamed Condition'}</div>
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
                      { key: 'edit', label: 'Edit rule', icon: <EditOutlined />, onClick: () => onEdit(script, (updated) => handleRuleChange(idx, updated)) },
                      { key: 'delete', label: 'Delete rule', danger: true, icon: <DeleteOutlined />, onClick: () => handleRuleDelete(idx) }
                    ]
                  }} trigger={['click']} placement="bottomRight">
                    <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-500 hover:bg-gray-200" />
                  </Dropdown>
                </div>
              </div>
            )}
          </div>
        ))}
        {rules.length === 0 && <div className="text-[10px] text-gray-400 italic">Empty group.</div>}
      </div>
    </div>
  );
};
import { MultiHandleNode, getNodeStyle } from '@/components/workflow/CustomNode';
const nodeTypes = { custom: MultiHandleNode };

const initialNodes: any[] = [
  { id: '1', type: 'custom', position: { x: 250, y: 50 }, data: { label: 'Khởi tạo', category: 'TO_DO', allowGlobal: true }, style: getNodeStyle({ category: 'TO_DO' }) },
];

export { KeyValueEditor, ConditionGroup };