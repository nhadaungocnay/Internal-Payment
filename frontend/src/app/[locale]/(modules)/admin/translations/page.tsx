'use client';

import React, { useState, useEffect } from 'react';
import { Table, Tabs, Input, Button, Space, Card, Tag } from 'antd';
import { message } from '@/lib/feedback';
import axios from '@/lib/axios';

interface Locale {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

interface TranslationItem {
  id: string;
  key: string;
  values: Record<string, string>;
}

export default function TranslationsAdminPage() {
  const [locales, setLocales] = useState<Locale[]>([]);
  const [translations, setTranslations] = useState<TranslationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editedData, setEditedData] = useState<Record<string, Record<string, string>>>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resLocales, resTranslations] = await Promise.all([
        axios.get('/translations/locales'),
        axios.get('/translations/admin/list'),
      ]);
      setLocales(resLocales.data);
      setTranslations(resTranslations.data);
      setEditedData({});
    } catch (error) {
      message.error('Failed to load translations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleValueChange = (keyId: string, localeCode: string, newValue: string) => {
    setEditedData((prev) => ({
      ...prev,
      [keyId]: {
        ...(prev[keyId] || {}),
        [localeCode]: newValue,
      },
    }));
  };

  const handleSave = async () => {
    const payload = Object.keys(editedData).map((keyId) => {
      const originalItem = translations.find((t) => t.id === keyId);
      return {
        key: originalItem?.key,
        values: editedData[keyId],
      };
    }).filter(i => i.key);

    if (payload.length === 0) {
      message.info('No changes to save');
      return;
    }

    setSaving(true);
    try {
      await axios.post('/translations/admin/save', payload);
      message.success('Translations saved successfully');
      await fetchData();
    } catch (error) {
      message.error('Failed to save translations');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      width: 250,
      render: (text: string) => <strong style={{ color: '#1677ff' }}>{text}</strong>,
    },
    ...locales.map((loc) => ({
      title: loc.name,
      dataIndex: ['values', loc.code],
      key: loc.code,
      render: (text: string, record: TranslationItem) => {
        const editedValue = editedData[record.id]?.[loc.code];
        const displayValue = editedValue !== undefined ? editedValue : (text || '');
        return (
          <Input.TextArea
            autoSize={{ minRows: 1, maxRows: 4 }}
            value={displayValue}
            onChange={(e) => handleValueChange(record.id, loc.code, e.target.value)}
          />
        );
      },
    })),
  ];

  const localeColumns = [
    { title: 'Code', dataIndex: 'code', key: 'code', render: (t: string) => <Tag color="blue">{t}</Tag> },
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Status', dataIndex: 'isActive', key: 'isActive', render: (val: boolean) => <Tag color={val ? 'green' : 'red'}>{val ? 'Active' : 'Inactive'}</Tag> },
  ];

  return (
    <Card title="Translation Management" extra={
      <Space>
        <Button onClick={fetchData} loading={loading}>Refresh</Button>
        <Button type="primary" onClick={handleSave} loading={saving}>Save Changes</Button>
      </Space>
    }>
      <Tabs
        defaultActiveKey="editor"
        items={[
          {
            key: 'editor',
            label: 'Translation Editor',
            children: (
              <Table
                rowKey="id"
                columns={columns}
                dataSource={translations}
                loading={loading}
                pagination={{ pageSize: 50 }}
                scroll={{ x: 1000 }}
              />
            ),
          },
          {
            key: 'locales',
            label: 'Languages',
            children: (
              <Table
                rowKey="id"
                columns={localeColumns}
                dataSource={locales}
                loading={loading}
                pagination={false}
              />
            ),
          },
        ]}
      />
    </Card>
  );
}
