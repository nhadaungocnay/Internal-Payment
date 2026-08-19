import React, { useState, useEffect } from 'react';
import { Dropdown, Button, Space, Select, Input, InputNumber, MenuProps } from 'antd';
import { PlusOutlined, CloseOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

export interface FilterFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'date' | 'api-select';
  options?: { label: string; value: any }[]; // Used if type === 'select'
  apiUrl?: string; // Used if type === 'api-select'
  labelField?: string; // Used if type === 'api-select'
  valueField?: string; // Used if type === 'api-select'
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
  apiUrl?: string;
  labelField?: string;
  valueField?: string;
}

interface DynamicFilterProps {
  config: FilterFieldConfig[];
  onChange: (filtersJSON: string) => void;
}

interface AsyncSelectFilterProps {
  apiUrl: string;
  valueField?: string;
  labelField?: string;
  value: any;
  onChange: (val: any) => void;
}

const AsyncSelectFilter = ({ apiUrl, valueField = 'id', labelField = 'name', value, onChange }: AsyncSelectFilterProps) => {
  const [options, setOptions] = useState<{ label: string; value: any }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await api.get(apiUrl);
        const rawData = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        if (active) {
          setOptions(rawData.map((item: any) => {
            let label = item[labelField];
            if (!label) {
              if (item.Period && item.Budget) {
                label = `${item.Period.PeriodName} - ${item.Budget.BudgetName}`;
              } else if (item.Budget) {
                label = item.Budget.BudgetName;
              } else if (item.Period) {
                label = item.Period.PeriodName;
              } else {
                label = item.name || item.id;
              }
            }
            return {
              label,
              value: item[valueField] || item.id
            };
          }));
        }
      } catch (err) {
        console.error('Failed to load filter options from ' + apiUrl, err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [apiUrl, valueField, labelField]);

  return (
    <Select
      mode="multiple"
      size="small"
      variant="borderless"
      placeholder={loading ? 'Đang tải...' : 'Chọn...'}
      value={value}
      onChange={onChange}
      options={options}
      loading={loading}
      style={{ minWidth: 120 }}
      dropdownMatchSelectWidth={false}
    />
  );
};

export default function DynamicFilter({ config, onChange }: DynamicFilterProps) {
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>([]);

  const previousJsonStr = React.useRef<string | null>(null);

  // Notify parent on change
  useEffect(() => {
    const validFilters = activeFilters.filter(f => f.value !== undefined && f.value !== null && (Array.isArray(f.value) ? f.value.length > 0 : f.value !== ''));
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

    const newFilter: ActiveFilter = {
      id: Math.random().toString(36).substring(7),
      field: fieldConf.key,
      label: fieldConf.label,
      type: fieldConf.type,
      op: fieldConf.defaultOp || (fieldConf.type === 'text' ? 'like' : (fieldConf.type === 'select' || fieldConf.type === 'api-select') ? 'in' : 'eq'),
      value: (fieldConf.type === 'select' || fieldConf.type === 'api-select') ? [] : '',
      options: fieldConf.options,
      apiUrl: fieldConf.apiUrl,
      labelField: fieldConf.labelField,
      valueField: fieldConf.valueField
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
            {f.type === 'api-select' && (
              <AsyncSelectFilter
                apiUrl={f.apiUrl || ''}
                labelField={f.labelField}
                valueField={f.valueField}
                value={f.value}
                onChange={(val) => handleValueChange(f.id, val)}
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
