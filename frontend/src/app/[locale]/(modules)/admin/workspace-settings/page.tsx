"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Empty, Row, Select, Space, Spin, Tabs, Typography } from 'antd';
import { message } from '@/lib/feedback';
import {
  AccountBookOutlined,
  AppstoreOutlined,
  FileTextOutlined,
  ReloadOutlined,
  SaveOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import { apiClient } from '@/lib/axios';
import { useAuthStore } from '@/store/useAuthStore';

const { Title, Text } = Typography;

// ---------------- TYPES ----------------
type WorkspaceCard = {
  key: string;
  title: string;
  defaultStatuses: string[];
};

type WorkspaceSubsystem = {
  code: string;
  name: string;
  defaultCards: WorkspaceCard[];
};

type WorkspaceManifest = {
  workspaceCode: string;
  name: string;
  routePath: string;
  icon: string;
  subsystems: WorkspaceSubsystem[];
};

// overrides[workspaceCode][subsystemCode][cardKey] = status codes
type SettingsOverrides = Record<string, Record<string, Record<string, string[]>>>;

type SystemStatus = {
  StatusCode: string;
  StatusName: string;
};

type ApiErrorBody = { response?: { data?: { message?: string } } };

const getApiErrorMessage = (err: unknown, fallback: string): string =>
  (err as ApiErrorBody)?.response?.data?.message || fallback;

const cardValueKey = (wsCode: string, subCode: string, cardKey: string): string =>
  `${wsCode}:${subCode}:${cardKey}`;

/**
 * Icon lookup by manifest icon name (DECISION-040 registry field).
 * Unknown names fall back to a generic icon — tab rendering never depends
 * on this map, so new workspaces always get a tab.
 */
const WORKSPACE_ICONS: Record<string, React.ComponentType> = {
  FileTextOutlined,
  AccountBookOutlined,
  ShoppingCartOutlined,
};

const getWorkspaceIcon = (iconName?: string): React.ReactNode => {
  const IconComponent = (iconName && WORKSPACE_ICONS[iconName]) || AppstoreOutlined;
  return <IconComponent />;
};

const cardCountFor = (ws: WorkspaceManifest): number =>
  (ws.subsystems ?? []).reduce(
    (total, sub) => total + (sub.defaultCards ?? []).length,
    0,
  );

export default function WorkspaceSettingsPage() {
  const user = useAuthStore((state) => state.user);
  const isAdmin = Boolean(user?.roles?.includes('ADMIN'));

  const [registry, setRegistry] = useState<WorkspaceManifest[]>([]);
  const [statusOptions, setStatusOptions] = useState<SystemStatus[]>([]);
  const [cardValues, setCardValues] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchAll = useCallback(async () => {
    // NOTE: never setLoading(true) here — the mount effect calls this, and
    // synchronous setState inside an effect trips react-hooks/set-state-in-effect.
    // Initial state already starts as loading=true; the reload button spins up.
    try {
      const [registryRes, settingsRes, statusesRes] = await Promise.all([
        apiClient.get('/v1/workspace/registry'),
        apiClient.get('/v1/workspace/settings'),
        apiClient.get('/v1/workflows-crud/status'),
      ]);
      const manifests: WorkspaceManifest[] = registryRes.data?.data ?? [];
      const savedOverrides: SettingsOverrides = settingsRes.data?.data ?? {};
      setStatusOptions(statusesRes.data ?? []);
      setRegistry(manifests);
      // Prefill each card: override value if present, else registry defaults
      // (mirrors backend DECISION-039 resolution).
      const prefilled: Record<string, string[]> = {};
      for (const ws of manifests) {
        for (const sub of ws.subsystems ?? []) {
          for (const card of sub.defaultCards ?? []) {
            const vKey = cardValueKey(ws.workspaceCode, sub.code, card.key);
            prefilled[vKey] =
              savedOverrides?.[ws.workspaceCode]?.[sub.code]?.[card.key] ??
              card.defaultStatuses ??
              [];
          }
        }
      }
      setCardValues(prefilled);
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không tải được cấu hình Workspace'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAll();
  }, [fetchAll]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Backend rejects empty-array leaves with 400; a missing leaf falls back
      // to defaults (DECISION-039) — so empty selections are omitted.
      const payload: SettingsOverrides = {};
      for (const ws of registry) {
        for (const sub of ws.subsystems ?? []) {
          for (const card of sub.defaultCards ?? []) {
            const codes = cardValues[cardValueKey(ws.workspaceCode, sub.code, card.key)] ?? [];
            if (codes.length === 0) continue;
            payload[ws.workspaceCode] = payload[ws.workspaceCode] ?? {};
            payload[ws.workspaceCode][sub.code] = payload[ws.workspaceCode][sub.code] ?? {};
            payload[ws.workspaceCode][sub.code][card.key] = codes;
          }
        }
      }
      await apiClient.put('/v1/workspace/settings', payload);
      message.success('Đã lưu cấu hình Workspace thành công!');
      await fetchAll();
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Lưu cấu hình Workspace thất bại'));
    } finally {
      setSaving(false);
    }
  };

  const statusSelectOptions = useMemo(
    () => statusOptions.map((s) => ({ value: s.StatusCode, label: s.StatusCode })),
    [statusOptions],
  );

  const tabItems = useMemo(
    () =>
      registry.map((ws) => ({
        key: ws.workspaceCode,
        label: (
          <span>
            {getWorkspaceIcon(ws.icon)} {ws.name}
            <Badge count={cardCountFor(ws)} size="small" style={{ marginLeft: 8 }} />
          </span>
        ),
        children: (
          <div>
            {(ws.subsystems ?? []).map((sub) => (
              <div key={sub.code} style={{ marginBottom: 24 }}>
                <Title level={5} style={{ marginTop: 0 }}>
                  {sub.name}
                </Title>
                <Row gutter={[16, 16]}>
                  {(sub.defaultCards ?? []).map((card) => {
                    const vKey = cardValueKey(ws.workspaceCode, sub.code, card.key);
                    return (
                      <Col xs={24} md={12} xl={8} key={card.key}>
                        <Card size="small" title={card.title}>
                          <Select
                            mode="multiple"
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            placeholder="Chọn trạng thái hiển thị..."
                            style={{ width: '100%' }}
                            value={cardValues[vKey] ?? []}
                            onChange={(values: string[]) => {
                              setCardValues((prev) => ({ ...prev, [vKey]: values }));
                            }}
                            options={statusSelectOptions}
                          />
                        </Card>
                      </Col>
                    );
                  })}
                </Row>
              </div>
            ))}
          </div>
        ),
      })),
    [registry, statusSelectOptions, cardValues],
  );

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <Card>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 16,
        }}
      >
        <div>
          <Title level={4} style={{ marginTop: 0 }}>
            Cấu hình Workspace
          </Title>
          <Text type="secondary">
            Tùy chỉnh trạng thái hiển thị trên từng thẻ của mỗi không gian làm việc.
            Thẻ bị bỏ trống sẽ quay về cấu hình mặc định khi lưu.
          </Text>
        </div>
        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={async () => {
              setLoading(true);
              await fetchAll();
            }}
          >
            Tải lại
          </Button>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={saving}
            disabled={Boolean(user) && !isAdmin}
            onClick={handleSave}
          >
            Lưu Cấu Hình
          </Button>
        </Space>
      </div>

      {Boolean(user) && !isAdmin && (
        <Alert
          type="warning"
          showIcon
          title="Chỉ ADMIN mới có quyền lưu cấu hình Workspace."
          style={{ marginBottom: 16 }}
        />
      )}

      {registry.length === 0 ? (
        <Empty description="Chưa có không gian làm việc nào trong registry" />
      ) : (
        <Tabs items={tabItems} />
      )}
    </Card>
  );
}
