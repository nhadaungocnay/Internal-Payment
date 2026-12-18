'use client';
import React, { useState, useEffect } from 'react';
import { Select, Input, Spin, Badge, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';

const { Option } = Select;

export default function GlobalSearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length >= 2) {
        setLoading(true);
        try {
          const res = await api.get(`/v1/search?q=${encodeURIComponent(query)}`);
          setResults(res.data || []);
        } catch (error) {
          console.error('Lỗi tìm kiếm:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const handleSelect = (value: string, option: any) => {
    const item = option?.data || option?.props?.data;
    if (!item) return;
    // ttnb#392: dispatcher resolves SEQ -> correct document detail page
    // and enforces access (403 page for users without permission).
    const code = item.TransactionSEQ || item.id;
    setQuery('');
    setResults([]);
    if (code) {
      router.push(`/transaction/${code}`);
    }
  };

  return (
    <div style={{ width: 400, position: 'relative' }}>
      <Select
        showSearch
        value={query || undefined}
        placeholder="Tìm kiếm mã giao dịch, tờ trình..."
        style={{ width: '100%' }}
        defaultActiveFirstOption={false}
        suffixIcon={<SearchOutlined />}
        filterOption={false}
        onSearch={setQuery}
        onChange={handleSelect}
        notFoundContent={loading ? <Spin size="small" /> : null}
        options={(results || []).map(d => ({
          value: d.id,
          label: (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>{d.TransactionSEQ}</strong>
                <div style={{ fontSize: '12px', color: '#888' }}>{d.Title}</div>
              </div>
              <Tag color="blue">{d.StatusName}</Tag>
            </div>
          ),
          data: d,
        }))}
      />
    </div>
  );
}
