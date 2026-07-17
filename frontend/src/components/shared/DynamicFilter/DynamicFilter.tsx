import React, { useState, useEffect } from 'react';
import { Dropdown, Button, Space, Select, Input, InputNumber, MenuProps } from 'antd';
import { PlusOutlined, CloseOutlined } from '@ant-design/icons';

export interface FilterFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'date';
  options?: { label: string; value: any }[]; // Used if type === 'select'
  defaultOp?: 'eq' | 'in' | 'like' | 'gte' | 'lte';
}

export interface ActiveFilter {
  id: string;
  field: string;
  label: string;
  type: string;
  op: string;
  value: any;
  options?: any[];
}

interface DynamicFilterProps {
  config: FilterFieldConfig[];
  onChange: (filtersJSON: string) => void;
}

export default function DynamicFilter({ config, onChange }: DynamicFilterProps) {
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>([]);

  const previousJsonStr = React.useRef<string | null>(null);

  // Notify parent on change
  useEffect(() => {
    const validFilters = activeFilters.filter(f => f.value !== undefined && f.value !== null && f.value !== '');
    const jsonStr = JSON.stringify(validFilters.map(f => ({
      field: f.field,
      op: f.op,
      value: f.value
    })));
    
    if (previousJsonStr.current !== jsonStr) {
      previousJsonStr.current = jsonStr;
      onChange(jsonStr);
    }
  }, [activeFilters, onChange]);

  const handleAddField = (info: any) => {
    const fieldConf = config.find(c => c.key === info.key);
    if (!fieldConf) return;

    // Check if already exists to avoid duplicate pills for same field, or allow it. We'll allow it.
    const newFilter: ActiveFilter = {
      id: Math.random().toString(36).substring(7),
      field: fieldConf.key,
      label: fieldConf.label,
      type: fieldConf.type,
      op: fieldConf.defaultOp || (fieldConf.type === 'text' ? 'like' : fieldConf.type === 'select' ? 'in' : 'eq'),
      value: fieldConf.type === 'select' ? [] : '',
      options: fieldConf.options
    };

    setActiveFilters([...activeFilters, newFilter]);
  };

  const handleRemoveField = (id: string) => {
    setActiveFilters(activeFilters.filter(f => f.id !== id));
  };

  const handleValueChange = (id: string, value: any) => {
    setActiveFilters(activeFilters.map(f => f.id === id ? { ...f, value } : f));
  };

  const menuItems: MenuProps['items'] = config.map(c => ({
    key: c.key,
    label: c.label
  }));

  return (
    <div className="dynamic-filter-container flex flex-wrap gap-2 items-center">
      {activeFilters.map(f => (
        <div key={f.id} className="filter-pill flex items-center bg-gray-100 border border-gray-300 rounded overflow-hidden">
          <div className="filter-label px-2 py-1 bg-gray-200 text-gray-700 text-sm font-medium border-r border-gray-300">
            {f.label}
          </div>
          <div className="filter-input px-1">
            {f.type === 'select' && (
              <Select
                mode="multiple"
                size="small"
                variant="borderless"
                placeholder="Chọn..."
                value={f.value}
                onChange={(val) => handleValueChange(f.id, val)}
                options={f.options}
                style={{ minWidth: 100 }}
                dropdownMatchSelectWidth={false}
              />
            )}
            {f.type === 'text' && (
              <Input
                size="small"
                variant="borderless"
                placeholder="Nhập..."
                value={f.value}
                onChange={(e) => handleValueChange(f.id, e.target.value)}
                style={{ width: 120 }}
              />
            )}
            {f.type === 'number' && (
              <InputNumber
                size="small"
                variant="borderless"
                placeholder="Nhập..."
                value={f.value}
                onChange={(val) => handleValueChange(f.id, val)}
                style={{ width: 100 }}
              />
            )}
          </div>
          <div 
            className="filter-close px-2 py-1 text-gray-500 hover:text-red-500 hover:bg-red-50 cursor-pointer border-l border-gray-300"
            onClick={() => handleRemoveField(f.id)}
          >
            <CloseOutlined style={{ fontSize: '10px' }} />
          </div>
        </div>
      ))}

      <Dropdown menu={{ items: menuItems, onClick: handleAddField }} trigger={['click']}>
        <Button size="small" type="dashed" icon={<PlusOutlined />}>
          Thêm bộ lọc
        </Button>
      </Dropdown>
    </div>
  );
}
