import React, { useState } from 'react';
import { Button } from 'antd';

export interface ConditionNode {
  operator?: 'AND' | 'OR';
  rules?: ConditionNode[];
  code?: string;
}

interface QueryBuilderProps {
  value: ConditionNode;
  onChange: (value: ConditionNode) => void;
}

export const QueryBuilder: React.FC<QueryBuilderProps> = ({ value, onChange }) => {
  const isGroup = !!value.operator;

  const handleOperatorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...value, operator: e.target.value as 'AND' | 'OR' });
  };

  const handleAddRule = () => {
    if (value.rules) {
      onChange({ ...value, rules: [...value.rules, { code: '' }] });
    }
  };

  const handleAddGroup = () => {
    if (value.rules) {
      onChange({ ...value, rules: [...value.rules, { operator: 'AND', rules: [{ code: '' }] }] });
    }
  };

  const handleRuleChange = (index: number, newValue: ConditionNode) => {
    if (value.rules) {
      const newRules = [...value.rules];
      newRules[index] = newValue;
      onChange({ ...value, rules: newRules });
    }
  };

  const handleRemove = (index: number) => {
    if (value.rules) {
      const newRules = [...value.rules];
      newRules.splice(index, 1);
      onChange({ ...value, rules: newRules });
    }
  };

  if (!isGroup) {
    // Leaf node
    return (
      <div className="flex items-center space-x-2 my-2">
        <input 
          className="border p-1 rounded flex-1 text-sm" 
          value={value.code || ''} 
          onChange={(e) => onChange({ ...value, code: e.target.value })}
          placeholder="Mã điều kiện (VD: AMOUNT_>_10M)"
        />
      </div>
    );
  }

  // Group node
  return (
    <div className="border border-blue-200 rounded p-4 bg-blue-50 my-2 shadow-sm">
      <div className="flex items-center space-x-2 mb-2">
        <select 
          className="border p-1 rounded font-semibold text-blue-700 text-sm"
          value={value.operator}
          onChange={handleOperatorChange}
        >
          <option value="AND">AND (Tất cả)</option>
          <option value="OR">OR (Một trong)</option>
        </select>
        <Button size="small" onClick={handleAddRule}>+ Điều kiện</Button>
        <Button size="small" onClick={handleAddGroup}>+ Nhóm (Group)</Button>
      </div>

      <div className="pl-6 border-l-2 border-blue-300 ml-2">
        {value.rules?.map((rule, index) => (
          <div key={index} className="flex items-start">
            <div className="flex-1">
              <QueryBuilder value={rule} onChange={(val) => handleRuleChange(index, val)} />
            </div>
            <Button 
              type="text" 
              danger
              size="small" 
              className="mt-2 ml-2" 
              onClick={() => handleRemove(index)}
            >
              Xóa
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
