'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Handlebars from 'handlebars';
import DOMPurify from 'dompurify';
import { Tabs, Table, Button, Input, InputNumber, Select, Modal, Form, Popconfirm, Tag, Space, Card, Typography, Divider, Drawer, Switch, Alert, Radio, Tooltip } from 'antd';
import { message } from '@/lib/feedback';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SettingOutlined,
  BellOutlined,
  MailOutlined,
  FileTextOutlined,
  AppstoreOutlined,
  ApiOutlined,
  SaveOutlined,
  CodeOutlined,
  EyeOutlined,
  SendOutlined,
} from '@ant-design/icons';
import { apiClient } from '@/lib/axios';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

// Monaco editor loads client-side only (avoid SSR hydration/bundle regression)
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => <TextArea rows={10} disabled placeholder="Đang tải editor..." />,
});

// ---------------- TEMPLATE EDITOR CONSTANTS ----------------
const MOCK_CONTEXT = {
  TransactionSEQ: 'ADV-000123',
  Title: 'Tạm ứng chi phí Laptop nhân viên',
  StatusCode: 'APPROVED',
  StatusName: 'Đã duyệt',
  CreatedAt: '2026-08-20T09:30:00',
  DepartmentName: 'Phòng IT',
  RequesterName: 'Nguyễn Văn IT',
  RequesterEmail: 'it.requester@company.com',
  CurrentApproverName: 'Trần Thị CFO',
  TotalAmount: 15000000,
  CurrencyCode: 'VND',
  Items: [
    { No: 1, ItemName: 'Laptop Dell XPS 13', Unit: 'Cái', Quantity: 1, Price: 12000000, Amount: 12000000 },
    { No: 2, ItemName: 'Phụ kiện màn hình', Unit: 'Bộ', Quantity: 1, Price: 3000000, Amount: 3000000 },
  ],
};

const VARIABLE_GROUPS = [
  {
    label: 'Giao dịch',
    variables: [
      { label: 'Mã phiếu', tag: '{{TransactionSEQ}}' },
      { label: 'Tiêu đề', tag: '{{Title}}' },
      { label: 'Mã trạng thái', tag: '{{StatusCode}}' },
      { label: 'Tên trạng thái', tag: '{{StatusName}}' },
      { label: 'Ngày tạo', tag: '{{CreatedAt}}' },
      { label: 'Phòng ban', tag: '{{DepartmentName}}' },
    ],
  },
  {
    label: 'Người dùng',
    variables: [
      { label: 'Người đề xuất', tag: '{{RequesterName}}' },
      { label: 'Email người đề xuất', tag: '{{RequesterEmail}}' },
      { label: 'Người duyệt hiện tại', tag: '{{CurrentApproverName}}' },
    ],
  },
  {
    label: 'Tài chính',
    variables: [
      { label: 'Tổng tiền (số)', tag: '{{TotalAmount}}' },
      { label: 'Tổng tiền (VND)', tag: '{{formatCurrency TotalAmount "VND"}}' },
      { label: 'Tổng tiền (USD)', tag: '{{formatCurrency TotalAmount "USD"}}' },
      { label: 'Ngày (DD/MM/YYYY)', tag: '{{formatDate CreatedAt "DD/MM/YYYY"}}' },
      { label: 'Ngày giờ đầy đủ', tag: '{{formatDateTime CreatedAt}}' },
      { label: 'Badge trạng thái', tag: '{{statusBadge StatusName StatusCode}}' },
    ],
  },
  {
    label: 'Chi tiết mặt hàng',
    variables: [
      { label: 'Bảng chi tiết', tag: '{{renderDetailTable Items}}' },
      { label: 'Vòng lặp mỗi mục', tag: '{{#each Items}}…{{/each}}' },
    ],
  },
];

// Register client-side Handlebars helpers (mirror backend handlebars-helpers.ts)
const formatVnd = (val: number | string): string =>
  Number(val || 0).toLocaleString('vi-VN') + ' ₫';

Handlebars.registerHelper('formatCurrency', (val: unknown, currency?: string) => {
  const n = Number(val || 0);
  if (currency === 'USD') return n.toLocaleString('en-US') + ' $';
  return n.toLocaleString('vi-VN') + ' ₫';
});

Handlebars.registerHelper('formatDate', (val: unknown, pattern?: string) => {
  const d = new Date(String(val || ''));
  if (Number.isNaN(d.getTime())) return String(val ?? '');
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return pattern === 'DD/MM/YYYY' ? `${dd}/${mm}/${yyyy}` : `${dd}/${mm}/${yyyy}`;
});

Handlebars.registerHelper('formatDateTime', (val: unknown) => {
  const d = new Date(String(val || ''));
  if (Number.isNaN(d.getTime())) return String(val ?? '');
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
});

Handlebars.registerHelper('statusBadge', (statusName: unknown, statusCode: unknown) => {
  const code = String(statusCode || '').toUpperCase();
  const color = code === 'APPROVED' || code === 'PAID' ? '#52c41a' : code === 'REJECTED' ? '#ff4d4f' : '#faad14';
  return new Handlebars.SafeString(
    `<span style="background:${color};color:#fff;padding:2px 8px;border-radius:4px;font-size:12px;">${String(statusName ?? code)}</span>`,
  );
});

Handlebars.registerHelper('ifEquals', function (
  this: unknown,
  a: unknown,
  b: unknown,
  options: Handlebars.HelperOptions,
) {
  return a === b ? options.fn(this) : options.inverse(this);
});

Handlebars.registerHelper('ifGt', function (
  this: unknown,
  a: unknown,
  b: unknown,
  options: Handlebars.HelperOptions,
) {
  return Number(a) > Number(b) ? options.fn(this) : options.inverse(this);
});

Handlebars.registerHelper('renderDetailTable', (items: unknown) => {
  const rows = Array.isArray(items) ? items : [];
  const head = '<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;"><thead><tr><th>No</th><th>ItemName</th><th>Unit</th><th>Quantity</th><th>Price</th><th>Amount</th></tr></thead><tbody>';
  const body = rows
    .map((it) => {
      const item = it as {
        No?: number;
        ItemName?: string;
        Unit?: string;
        Quantity?: number;
        Price?: number;
        Amount?: number;
      };
      return `<tr><td>${item.No ?? ''}</td><td>${item.ItemName ?? ''}</td><td>${item.Unit ?? ''}</td><td>${item.Quantity ?? ''}</td><td>${formatVnd(item.Price ?? 0)}</td><td>${formatVnd(item.Amount ?? 0)}</td></tr>`;
    })
    .join('');
  return new Handlebars.SafeString(`${head}${body}</tbody></table>`);
});

// ---------------- TYPES: SETTINGS ----------------
type SmtpSettingsValues = {
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_SECURE: boolean;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  SMTP_FROM_NAME?: string;
};

type SmtpTestDetail = {
  ok?: boolean;
  message?: string;
  code?: string;
  timeMs?: number;
};

type ApiErrorBody = { response?: { data?: { message?: string } } };

const getApiErrorMessage = (err: unknown, fallback: string): string =>
  (err as ApiErrorBody)?.response?.data?.message || fallback;

export default function NotificationSchemesPage() {
  const { formatCurrency } = useSystemFormatter();
  const [activeTab, setActiveTab] = useState('schemes');

  // ---------------- STATE: SCHEMES ----------------
  const [schemes, setSchemes] = useState<any[]>([]);
  const [loadingSchemes, setLoadingSchemes] = useState(false);
  const [isSchemeModalOpen, setIsSchemeModalOpen] = useState(false);
  const [editingScheme, setEditingScheme] = useState<any>(null);
  const [schemeForm] = Form.useForm();

  // ---------------- STATE: RULES DRAWER ----------------
  const [selectedScheme, setSelectedScheme] = useState<any>(null);
  const [isRuleDrawerOpen, setIsRuleDrawerOpen] = useState(false);
  const [schemeRules, setSchemeRules] = useState<any[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [ruleForm] = Form.useForm();

  // ---------------- STATE: EVENTS ----------------
  const [events, setEvents] = useState<any[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [eventForm] = Form.useForm();

  // ---------------- STATE: TEMPLATES ----------------
  const [templates, setTemplates] = useState<any[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [templateForm] = Form.useForm();

  // ---------------- STATE: TEMPLATE EDITOR (Dual-Mode) ----------------
  const [editorMode, setEditorMode] = useState<'visual' | 'html'>('html');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [previewError, setPreviewError] = useState<string>('');
  const [testEmailTarget, setTestEmailTarget] = useState<string>('');
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [isTestEmailModalOpen, setIsTestEmailModalOpen] = useState(false);

  // Compile template with mock context for live preview
  const compilePreview = (bodyTemplate: string) => {
  const { formatCurrency } = useSystemFormatter();
    try {
      const compiled = Handlebars.compile(bodyTemplate || '');
      setPreviewHtml(compiled(MOCK_CONTEXT));
      setPreviewError('');
    } catch (err: any) {
      setPreviewHtml('');
      setPreviewError(err?.message || 'Lỗi biên dịch Handlebars');
    }
  };

  // Insert a variable tag into the BodyTemplate at the end of the current value
  const insertVariable = (tag: string) => {
    const current = templateForm.getFieldValue('BodyTemplate') || '';
    templateForm.setFieldValue('BodyTemplate', `${current}${current ? '\n' : ''}${tag}`);
    if (editorMode === 'html') {
      compilePreview(`${current}${current ? '\n' : ''}${tag}`);
    }
    message.info(`Đã chèn: ${tag}`);
  };

  const handleSendTestEmail = async () => {
    if (!testEmailTarget) {
      message.warning('Vui lòng nhập email nhận thử');
      return;
    }
    setSendingTestEmail(true);
    try {
      const code = templateForm.getFieldValue('TemplateCode');
      const bodyTemplate = templateForm.getFieldValue('BodyTemplate');
      const titleTemplate = templateForm.getFieldValue('TitleTemplate');
      const res = await apiClient.post('/v1/notification-schemes/templates/test-email', {
        templateCode: code || undefined,
        targetEmail: testEmailTarget,
        mockContext: {
          ...MOCK_CONTEXT,
          BodyTemplate: bodyTemplate,
          TitleTemplate: titleTemplate,
        },
      });
      const result = res.data;
      if (result?.Status === 'FAILED' || result?.ok === false) {
        message.error(result?.ErrorMessage || 'Gửi email thử thất bại');
      } else {
        message.success(
          result?.Status
            ? `Đã ghi nhận giao dịch email: ${result.Status}`
            : 'Đã gửi email thử thành công',
        );
      }
      setIsTestEmailModalOpen(false);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Gửi email thử thất bại');
    } finally {
      setSendingTestEmail(false);
    }
  };

  // ---------------- FETCH APIS ----------------
  const fetchSchemes = async () => {
    setLoadingSchemes(true);
    try {
      const res = await apiClient.get('/v1/notification-schemes');
      setSchemes(res.data || []);
    } catch (err: any) {
      message.error('Không thể tải danh sách Bộ quy tắc thông báo');
    } finally {
      setLoadingSchemes(false);
    }
  };

  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await apiClient.get('/v1/notification-schemes/events');
      setEvents(res.data || []);
    } catch (err: any) {
      message.error('Không thể tải danh mục Sự kiện');
    } finally {
      setLoadingEvents(false);
    }
  };

  const fetchTemplates = async () => {
    setLoadingTemplates(true);
    try {
      const res = await apiClient.get('/v1/notification-schemes/templates');
      setTemplates(res.data || []);
    } catch (err: any) {
      message.error('Không thể tải danh sách Mẫu tin nhắn');
    } finally {
      setLoadingTemplates(false);
    }
  };

  const fetchSchemeRules = async (schemeId: string) => {
    setLoadingRules(true);
    try {
      const res = await apiClient.get(`/v1/notification-schemes/${schemeId}/rules`);
      setSchemeRules(res.data || []);
    } catch (err: any) {
      message.error('Không thể tải danh sách quy tắc');
    } finally {
      setLoadingRules(false);
    }
  };

  const [settingsForm] = Form.useForm();
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpTestOk, setSmtpTestOk] = useState<boolean | null>(null);
  const [smtpTestDetail, setSmtpTestDetail] = useState<SmtpTestDetail | null>(
    null,
  );
  const [isSmtpErrorModalOpen, setIsSmtpErrorModalOpen] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await apiClient.get('/v1/notification-schemes/settings');
      const data = res.data || {};
      // SMTP_PASS comes masked from backend (••••••xx) — never shows raw plaintext.
      settingsForm.setFieldsValue({
        SMTP_HOST: data.SMTP_HOST || '',
        SMTP_PORT: data.SMTP_PORT || 587,
        SMTP_SECURE: !!data.SMTP_SECURE,
        SMTP_USER: data.SMTP_USER || '',
        SMTP_PASS: data.SMTP_PASS || '',
        SMTP_FROM_NAME: data.SMTP_FROM_NAME || '',
      });
    } catch {
      message.error('Không thể tải cấu hình SMTP');
    }
  };

  // fetchSettings is mount-only and reads settingsForm (stable per antd docs);
  // exhaustive-deps flags it because the compiler cannot prove Form.useForm() stability.
  useEffect(() => {
    fetchSchemes();
    fetchEvents();
    fetchTemplates();
    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only; fetchSettings reads settingsForm
  }, []);

  // ---------------- SCHEME ACTIONS ----------------
  const handleSaveScheme = async (values: any) => {
    try {
      if (editingScheme) {
        await apiClient.put(`/v1/notification-schemes/${editingScheme.id}`, values);
        message.success('Cập nhật Bộ quy tắc thành công');
      } else {
        await apiClient.post('/v1/notification-schemes', values);
        message.success('Tạo mới Bộ quy tắc thành công');
      }
      setIsSchemeModalOpen(false);
      schemeForm.resetFields();
      setEditingScheme(null);
      fetchSchemes();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleDeleteScheme = async (id: string) => {
    try {
      await apiClient.delete(`/v1/notification-schemes/${id}`);
      message.success('Xóa Bộ quy tắc thành công');
      fetchSchemes();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Xóa thất bại');
    }
  };

  const openRulesDrawer = (scheme: any) => {
    setSelectedScheme(scheme);
    setIsRuleDrawerOpen(true);
    fetchSchemeRules(scheme.id);
  };

  // ---------------- RULE ACTIONS ----------------
  const handleAddRule = async (values: any) => {
    if (!selectedScheme) return;
    try {
      await apiClient.post(`/v1/notification-schemes/${selectedScheme.id}/rules`, values);
      message.success('Thêm quy tắc mới thành công');
      ruleForm.resetFields();
      fetchSchemeRules(selectedScheme.id);
      fetchSchemes();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Thêm quy tắc thất bại');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      await apiClient.delete(`/v1/notification-schemes/rules/${ruleId}`);
      message.success('Đã xóa quy tắc');
      if (selectedScheme) {
        fetchSchemeRules(selectedScheme.id);
        fetchSchemes();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Xóa quy tắc thất bại');
    }
  };

  // ---------------- EVENT ACTIONS ----------------
  const handleSaveEvent = async (values: any) => {
    try {
      if (editingEvent) {
        await apiClient.put(`/v1/notification-schemes/events/${editingEvent.id}`, values);
        message.success('Cập nhật sự kiện thành công');
      } else {
        await apiClient.post('/v1/notification-schemes/events', values);
        message.success('Thêm sự kiện thành công');
      }
      setIsEventModalOpen(false);
      eventForm.resetFields();
      setEditingEvent(null);
      fetchEvents();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await apiClient.delete(`/v1/notification-schemes/events/${id}`);
      message.success('Đã xóa sự kiện');
      fetchEvents();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Xóa sự kiện thất bại');
    }
  };

  // ---------------- TEMPLATE ACTIONS ----------------
  const handleSaveTemplate = async (values: any) => {
    try {
      if (editingTemplate) {
        await apiClient.put(`/v1/notification-schemes/templates/${editingTemplate.TemplateCode}`, values);
        message.success('Cập nhật mẫu tin nhắn thành công');
      } else {
        await apiClient.post('/v1/notification-schemes/templates', values);
        message.success('Tạo mẫu tin nhắn thành công');
      }
      setIsTemplateModalOpen(false);
      templateForm.resetFields();
      setEditingTemplate(null);
      fetchTemplates();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleDeleteTemplate = async (code: string) => {
    try {
      await apiClient.delete(`/v1/notification-schemes/templates/${code}`);
      message.success('Đã xóa mẫu tin nhắn');
      fetchTemplates();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Xóa mẫu thất bại');
    }
  };

  // ---------------- SETTINGS ACTIONS ----------------
  const handleSaveSettings = async (values: SmtpSettingsValues) => {
    setSavingSettings(true);
    try {
      await apiClient.put('/v1/notification-schemes/settings', values);
      message.success('Lưu cấu hình SMTP thành công');
      fetchSettings();
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Lưu cấu hình thất bại'));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    setSmtpTestOk(null);
    try {
      const res = await apiClient.post(
        '/v1/notification-schemes/settings/test-smtp',
        {},
      );
      const result = res.data;
      setSmtpTestDetail(result);
      if (result.ok) {
        setSmtpTestOk(true);
        message.success(result.message || 'Kết nối SMTP thành công');
      } else {
        setSmtpTestOk(false);
        setIsSmtpErrorModalOpen(true);
      }
    } catch (err) {
      setSmtpTestOk(false);
      setSmtpTestDetail({
        message:
          getApiErrorMessage(err, 'Không thể kiểm tra kết nối SMTP'),
      });
      setIsSmtpErrorModalOpen(true);
    } finally {
      setTestingSmtp(false);
    }
  };

  // ---------------- TABLE COLUMNS ----------------
  const schemeColumns = [
    {
      title: 'Tên Bộ Quy Tắc',
      dataIndex: 'SchemeName',
      key: 'SchemeName',
      render: (text: string, record: any) => (
        <div>
          <Text strong style={{ fontSize: 15 }}>{text}</Text>
          {record.Description && (
            <div style={{ color: '#8c8c8c', fontSize: 13 }}>{record.Description}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Số lượng Quy tắc',
      key: 'rulesCount',
      render: (_: any, record: any) => (
        <Tag color="blue">{record.Rules?.length || 0} quy tắc</Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="primary"
            icon={<SettingOutlined />}
            size="small"
            onClick={() => openRulesDrawer(record)}
          >
            Cấu hình Rules
          </Button>
          <Button
            icon={<EditOutlined />}
            size="small"
            onClick={() => {
              setEditingScheme(record);
              schemeForm.setFieldsValue(record);
              setIsSchemeModalOpen(true);
            }}
          />
          <Popconfirm
            title="Xóa Bộ quy tắc này?"
            onConfirm={() => handleDeleteScheme(record.id)}
          >
            <Button icon={<DeleteOutlined />} size="small" danger />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const eventColumns = [
    {
      title: 'Mã Sự Kiện',
      dataIndex: 'EventCode',
      key: 'EventCode',
      render: (text: string) => <Tag color="purple">{text}</Tag>,
    },
    {
      title: 'Tên Hiển Thị',
      dataIndex: 'EventName',
      key: 'EventName',
    },
    {
      title: 'Loại Sự Kiện',
      dataIndex: 'Type',
      key: 'Type',
      render: (type: string) => (
        <Tag color={type === 'SYSTEM' ? 'volcano' : 'green'}>{type}</Tag>
      ),
    },
    {
      title: 'Mô tả',
      dataIndex: 'Description',
      key: 'Description',
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            size="small"
            onClick={() => {
              setEditingEvent(record);
              eventForm.setFieldsValue(record);
              setIsEventModalOpen(true);
            }}
          />
          {record.Type !== 'SYSTEM' && (
            <Popconfirm
              title="Xóa sự kiện này?"
              onConfirm={() => handleDeleteEvent(record.id)}
            >
              <Button icon={<DeleteOutlined />} size="small" danger />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const templateColumns = [
    {
      title: 'Mã Mẫu',
      dataIndex: 'TemplateCode',
      key: 'TemplateCode',
      render: (text: string) => <Tag color="cyan">{text}</Tag>,
    },
    {
      title: 'Tên Mẫu',
      dataIndex: 'TemplateName',
      key: 'TemplateName',
      render: (text: string, record: any) => (
        <Space>
          <span>{text}</span>
          {record.IsPreset === true && (
            <Tag color="gold" style={{ marginInlineEnd: 0 }}>
              Mẫu chuẩn hệ thống
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Kênh',
      dataIndex: 'Channel',
      key: 'Channel',
      render: (ch: string) => (
        <Tag color={ch === 'EMAIL' ? 'gold' : 'blue'} icon={ch === 'EMAIL' ? <MailOutlined /> : <BellOutlined />}>
          {ch}
        </Tag>
      ),
    },
    {
      title: 'Tiêu đề Template',
      dataIndex: 'TitleTemplate',
      key: 'TitleTemplate',
      ellipsis: true,
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            size="small"
            onClick={() => {
              setEditingTemplate(record);
              templateForm.setFieldsValue(record);
              setEditorMode('html');
              compilePreview(record.BodyTemplate || '');
              setIsTemplateModalOpen(true);
            }}
          />
          <Popconfirm
            title="Xóa Mẫu tin nhắn này?"
            onConfirm={() => handleDeleteTemplate(record.TemplateCode)}
            disabled={record.IsPreset === true}
          >
            <Tooltip title={record.IsPreset === true ? 'Mẫu chuẩn hệ thống không thể xóa' : 'Xóa mẫu'}>
              <Button
                icon={<DeleteOutlined />}
                size="small"
                danger
                disabled={record.IsPreset === true}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const drawerRuleColumns = [
    {
      title: 'Sự kiện (Event)',
      dataIndex: 'EventCode',
      key: 'EventCode',
      render: (code: string) => <Tag color="purple">{code}</Tag>,
    },
    {
      title: 'Đối tượng nhận',
      dataIndex: 'RecipientType',
      key: 'RecipientType',
      render: (type: string, record: any) => (
        <span>
          <Tag color="geekblue">{type}</Tag>
          {record.RecipientValue && <Text type="secondary">({record.RecipientValue})</Text>}
        </span>
      ),
    },
    {
      title: 'Kênh',
      dataIndex: 'Channel',
      key: 'Channel',
      render: (ch: string) => (
        <Tag color={ch === 'EMAIL' ? 'gold' : 'blue'}>{ch}</Tag>
      ),
    },
    {
      title: 'Mã Template',
      dataIndex: 'TemplateCode',
      key: 'TemplateCode',
      render: (tpl: string) => <Tag color="cyan">{tpl}</Tag>,
    },
    {
      title: '',
      key: 'action',
      render: (_: any, record: any) => (
        <Popconfirm title="Xóa quy tắc này?" onConfirm={() => handleDeleteRule(record.id)}>
          <Button icon={<DeleteOutlined />} size="small" danger />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card style={{ marginBottom: 20 }}>
        <Title level={4}>
          <BellOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          Cấu hình Quy tắc Thông báo (Notification Schemes)
        </Title>
        <Paragraph type="secondary">
          Quản lý cơ chế gửi thông báo động theo mô hình Jira: Sự kiện (Event) ➡️ Bộ quy tắc (Scheme & Rules) ➡️ Mẫu tin nhắn (Templates).
        </Paragraph>
      </Card>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        type="card"
        items={[
          {
            key: 'schemes',
            label: (
              <span>
                <AppstoreOutlined /> Bộ quy tắc (Schemes)
              </span>
            ),
            children: (
              <Card>
                <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                  <Title level={5}>Danh sách Bộ quy tắc</Title>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      setEditingScheme(null);
                      schemeForm.resetFields();
                      setIsSchemeModalOpen(true);
                    }}
                  >
                    Tạo Bộ quy tắc mới
                  </Button>
                </div>
                <Table
                  dataSource={schemes}
                  columns={schemeColumns}
                  rowKey="id"
                  loading={loadingSchemes}
                  pagination={{ pageSize: 10 }}
                />
              </Card>
            ),
          },
          {
            key: 'events',
            label: (
              <span>
                <BellOutlined /> Từ điển Sự kiện (Events)
              </span>
            ),
            children: (
              <Card>
                <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                  <Title level={5}>Danh mục Sự kiện hệ thống & Workflow</Title>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      setEditingEvent(null);
                      eventForm.resetFields();
                      setIsEventModalOpen(true);
                    }}
                  >
                    Thêm Sự kiện Custom
                  </Button>
                </div>
                <Table
                  dataSource={events}
                  columns={eventColumns}
                  rowKey="id"
                  loading={loadingEvents}
                  pagination={{ pageSize: 10 }}
                />
              </Card>
            ),
          },
          {
            key: 'templates',
            label: (
              <span>
                <FileTextOutlined /> Mẫu tin nhắn (Templates)
              </span>
            ),
            children: (
              <Card>
                <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                  <Title level={5}>Thư viện Mẫu tin nhắn (Handlebars)</Title>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      setEditingTemplate(null);
                      templateForm.resetFields();
                      setEditorMode('html');
                      setPreviewHtml('');
                      setPreviewError('');
                      setIsTemplateModalOpen(true);
                    }}
                  >
                    Tạo Mẫu tin nhắn mới
                  </Button>
                </div>
                <Table
                  dataSource={templates}
                  columns={templateColumns}
                  rowKey="TemplateCode"
                  loading={loadingTemplates}
                  pagination={{ pageSize: 10 }}
                />
              </Card>
            ),
          },
          {
            key: 'settings',
            label: (
              <span>
                <SettingOutlined /> Cài đặt & Cấu hình
              </span>
            ),
            children: (
              <Card>
                <Title level={5}>Cấu hình SMTP</Title>
                {smtpTestOk === true && (
                  <Alert
                    type="success"
                    showIcon
                    title="Kết nối SMTP thành công"
                    description={
                      smtpTestDetail?.timeMs
                        ? `Phản hồi trong ${smtpTestDetail.timeMs}ms`
                        : undefined
                    }
                    style={{ marginBottom: 16 }}
                    closable
                    onClose={() => setSmtpTestOk(null)}
                  />
                )}
                <Form
                  form={settingsForm}
                  layout="vertical"
                  onFinish={handleSaveSettings}
                >
                  <Form.Item
                    name="SMTP_HOST"
                    label="SMTP Host"
                    rules={[{ required: true, message: 'Nhập địa chỉ SMTP Host' }]}
                  >
                    <Input placeholder="smtp.gmail.com" />
                  </Form.Item>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <Form.Item
                      name="SMTP_PORT"
                      label="SMTP Port"
                      initialValue={587}
                      style={{ width: 200 }}
                    >
                      <InputNumber min={1} max={65535} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="SMTP_SECURE"
                      label="SSL/TLS"
                      valuePropName="checked"
                      initialValue={false}
                    >
                      <Switch />
                    </Form.Item>
                  </div>
                  <Form.Item name="SMTP_USER" label="SMTP Username">
                    <Input placeholder="your-email@gmail.com" />
                  </Form.Item>
                  <Form.Item name="SMTP_PASS" label="SMTP Password">
                    <Input.Password
                      placeholder="••••••••"
                      visibilityToggle
                      autoComplete="new-password"
                    />
                  </Form.Item>
                  <Form.Item name="SMTP_FROM_NAME" label="Tên người gửi (From Name)">
                    <Input placeholder="Hệ thống Thanh toán nội bộ" />
                  </Form.Item>
                  <Form.Item>
                    <Space>
                      <Button
                        type="primary"
                        htmlType="submit"
                        icon={<SaveOutlined />}
                        loading={savingSettings}
                      >
                        Lưu cấu hình
                      </Button>
                      <Button
                        icon={<ApiOutlined />}
                        loading={testingSmtp}
                        onClick={handleTestSmtp}
                      >
                        Kiểm tra kết nối SMTP
                      </Button>
                    </Space>
                  </Form.Item>
                </Form>
              </Card>
            ),
          },
        ]}
      />

      {/* MODAL: CREATE/EDIT SCHEME */}
      <Modal
        title={editingScheme ? 'Cập nhật Bộ quy tắc' : 'Tạo mới Bộ quy tắc'}
        open={isSchemeModalOpen}
        onCancel={() => {
          setIsSchemeModalOpen(false);
          setEditingScheme(null);
        }}
        onOk={() => schemeForm.submit()}
      >
        <Form form={schemeForm} layout="vertical" onFinish={handleSaveScheme}>
          <Form.Item
            name="SchemeName"
            label="Tên Bộ quy tắc"
            rules={[{ required: true, message: 'Vui lòng nhập tên Bộ quy tắc' }]}
          >
            <Input placeholder="Ví dụ: Quy tắc thông báo cho Tạm ứng" />
          </Form.Item>
          <Form.Item name="Description" label="Mô tả">
            <TextArea rows={3} placeholder="Mô tả chi tiết áp dụng cho những phân hệ nào..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* MODAL: CREATE/EDIT EVENT */}
      <Modal
        title={editingEvent ? 'Cập nhật Sự kiện' : 'Thêm mới Sự kiện Workflow'}
        open={isEventModalOpen}
        onCancel={() => {
          setIsEventModalOpen(false);
          setEditingEvent(null);
        }}
        onOk={() => eventForm.submit()}
      >
        <Form form={eventForm} layout="vertical" onFinish={handleSaveEvent}>
          <Form.Item
            name="EventCode"
            label="Mã Sự kiện (Event Code)"
            rules={[{ required: true, message: 'Vui lòng nhập mã sự kiện' }]}
          >
            <Input placeholder="Ví dụ: WF_CFO_APPROVED" disabled={!!editingEvent} />
          </Form.Item>
          <Form.Item
            name="EventName"
            label="Tên Sự kiện"
            rules={[{ required: true, message: 'Vui lòng nhập tên sự kiện' }]}
          >
            <Input placeholder="Ví dụ: CFO Duyệt phiếu" />
          </Form.Item>
          <Form.Item name="Description" label="Mô tả">
            <TextArea rows={3} placeholder="Mô tả mục đích của sự kiện này..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* MODAL: CREATE/EDIT TEMPLATE */}
      <Modal
        title={editingTemplate ? 'Cập nhật Mẫu tin nhắn' : 'Tạo mới Mẫu tin nhắn'}
        open={isTemplateModalOpen}
        onCancel={() => {
          setIsTemplateModalOpen(false);
          setEditingTemplate(null);
          setPreviewHtml('');
          setPreviewError('');
        }}
        onOk={() => templateForm.submit()}
        width={900}
      >
        <Form form={templateForm} layout="vertical" onFinish={handleSaveTemplate}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item
              name="TemplateCode"
              label="Mã Mẫu (Template Code)"
              rules={[{ required: true, message: 'Vui lòng nhập mã mẫu' }]}
            >
              <Input placeholder="Ví dụ: TPL_TX_APPROVED_EMAIL" disabled={!!editingTemplate} />
            </Form.Item>
            <Form.Item
              name="Channel"
              label="Kênh phát hành"
              rules={[{ required: true, message: 'Vui lòng chọn kênh' }]}
            >
              <Select placeholder="Chọn kênh">
                <Option value="IN_APP">IN_APP (Thông báo popup chuông)</Option>
                <Option value="EMAIL">EMAIL (Thư điện tử)</Option>
              </Select>
            </Form.Item>
          </div>
          <Form.Item
            name="TemplateName"
            label="Tên Mẫu"
            rules={[{ required: true, message: 'Vui lòng nhập tên mẫu' }]}
          >
            <Input placeholder="Ví dụ: Thông báo duyệt qua email" />
          </Form.Item>
          <Form.Item name="TitleTemplate" label="Tiêu đề mẫu (Hỗ trợ {{TransactionSEQ}}, {{Title}}...)">
            <Input placeholder="Ví dụ: Giao dịch {{TransactionSEQ}} đã được duyệt" />
          </Form.Item>

          <Divider style={{ margin: '8px 0 16px' }}>
            <Space>
              <Radio.Group
                value={editorMode}
                onChange={(e) => {
                  const mode = e.target.value as 'visual' | 'html';
                  setEditorMode(mode);
                  const body = templateForm.getFieldValue('BodyTemplate') || '';
                  if (mode === 'html') compilePreview(body);
                }}
                optionType="button"
                buttonStyle="solid"
              >
                <Radio.Button value="html">
                  <CodeOutlined /> HTML Source
                </Radio.Button>
                <Radio.Button value="visual">
                  <EyeOutlined /> Visual
                </Radio.Button>
              </Radio.Group>
            </Space>
          </Divider>

          <Form.Item
            name="BodyTemplate"
            label="Nội dung mẫu (Handlebars)"
            rules={[{ required: true, message: 'Vui lòng nhập nội dung mẫu' }]}
          >
            {editorMode === 'html' ? (
              <MonacoEditor
                height="220px"
                language="html"
                theme="vs-dark"
                options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: 'on' }}
                onChange={(value) => {
                  templateForm.setFieldValue('BodyTemplate', value || '');
                  compilePreview(value || '');
                }}
              />
            ) : (
              <div
                contentEditable
                suppressContentEditableWarning
                style={{
                  border: '1px solid #d9d9d9',
                  borderRadius: 6,
                  padding: 8,
                  minHeight: 220,
                  maxHeight: 320,
                  overflow: 'auto',
                  background: '#fff',
                }}
                onInput={(e) => {
                  const html = (e.currentTarget as HTMLElement).innerHTML;
                  templateForm.setFieldValue('BodyTemplate', html);
                }}
                dangerouslySetInnerHTML={{
                  __html:
                    typeof window !== 'undefined'
                      ? DOMPurify.sanitize(
                          templateForm.getFieldValue('BodyTemplate') || '',
                        )
                      : '',
                }}
              />
            )}
          </Form.Item>

          {/* VARIABLE INSERTER + ACTIONS */}
          <Space wrap style={{ marginBottom: 12 }}>
            {VARIABLE_GROUPS.map((group) => (
              <Select
                key={group.label}
                size="small"
                placeholder={`Chèn biến: ${group.label}`}
                style={{ minWidth: 180 }}
                value={undefined}
                onChange={(tag: string) => insertVariable(tag)}
                options={group.variables.map((v) => ({
                  label: `${v.label} — ${v.tag}`,
                  value: v.tag,
                }))}
              />
            ))}
            <Button size="small" icon={<SendOutlined />} onClick={() => setIsTestEmailModalOpen(true)}>
              Gửi email thử
            </Button>
          </Space>

          {/* LIVE PREVIEW */}
          <Alert
            type="info"
            showIcon
            title="Xem trước (mock data)"
            description={
              previewError ? (
                <Text type="danger">{previewError}</Text>
              ) : previewHtml ? (
                <div
                  style={{
                    border: '1px solid #e8e8e8',
                    borderRadius: 4,
                    padding: 8,
                    maxHeight: 240,
                    overflow: 'auto',
                    background: '#fafafa',
                  }}
                  dangerouslySetInnerHTML={{
                    __html:
                      typeof window !== 'undefined'
                        ? DOMPurify.sanitize(previewHtml)
                        : previewHtml,
                  }}
                />
              ) : (
                <Text type="secondary">Nhập nội dung mẫu để xem trước kết quả biên dịch.</Text>
              )
            }
          />
        </Form>
      </Modal>

      {/* MODAL: SEND TEST EMAIL */}
      <Modal
        title="Gửi email thử"
        open={isTestEmailModalOpen}
        onCancel={() => {
          setIsTestEmailModalOpen(false);
          setTestEmailTarget('');
        }}
        onOk={handleSendTestEmail}
        okText="Gửi"
        confirmLoading={sendingTestEmail}
        destroyOnHidden
      >
        <Paragraph type="secondary">
          Email thử sẽ được biên dịch từ mẫu hiện tại với dữ liệu mẫu và gửi tới địa chỉ bên dưới (qua cấu hình
          SMTP đã lưu).
        </Paragraph>
        <Input
          placeholder="nguoi-nhan@example.com"
          value={testEmailTarget}
          onChange={(e) => setTestEmailTarget(e.target.value)}
          prefix={<MailOutlined />}
        />
      </Modal>

      {/* MODAL: SMTP TEST FAILURE DIAGNOSTIC */}
      <Modal
        title="Kiểm tra kết nối SMTP thất bại"
        open={isSmtpErrorModalOpen}
        onCancel={() => setIsSmtpErrorModalOpen(false)}
        onOk={() => setIsSmtpErrorModalOpen(false)}
        okText="Đóng"
      >
        <Alert
          type="error"
          showIcon
          title={smtpTestDetail?.message || 'Không thể kết nối đến máy chủ SMTP'}
          description={
            <div>
              {smtpTestDetail?.code && (
                <Paragraph style={{ marginBottom: 4 }}>
                  Mã lỗi: {smtpTestDetail.code}
                </Paragraph>
              )}
              {smtpTestDetail?.timeMs
                ? `Thời gian phản hồi: ${smtpTestDetail.timeMs}ms`
                : 'Kiểm tra lại Host, Port, SSL/TLS và thông tin đăng nhập.'}
            </div>
          }
        />
      </Modal>

      {/* DRAWER: MANAGE SCHEME RULES */}
      <Drawer
        title={
          <div>
            <span>Cấu hình Rules cho: </span>
            <Text strong style={{ color: '#1677ff' }}>{selectedScheme?.SchemeName}</Text>
          </div>
        }
        size="large"
        open={isRuleDrawerOpen}
        onClose={() => {
          setIsRuleDrawerOpen(false);
          setSelectedScheme(null);
        }}
      >
        <Card title="Thêm Quy tắc mới vào Scheme" size="small" style={{ marginBottom: 20 }}>
          <Form form={ruleForm} layout="vertical" onFinish={handleAddRule}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item
                name="EventCode"
                label="Sự kiện kích hoạt (Event)"
                rules={[{ required: true, message: 'Chọn sự kiện' }]}
              >
                <Select placeholder="Chọn sự kiện">
                  {events.map((e) => (
                    <Option key={e.EventCode} value={e.EventCode}>
                      [{e.Type}] {e.EventName} ({e.EventCode})
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name="Channel"
                label="Kênh gửi"
                rules={[{ required: true, message: 'Chọn kênh' }]}
              >
                <Select placeholder="Chọn kênh">
                  <Option value="IN_APP">IN_APP</Option>
                  <Option value="EMAIL">EMAIL</Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="RecipientType"
                label="Đối tượng nhận"
                rules={[{ required: true, message: 'Chọn đối tượng' }]}
              >
                <Select placeholder="Chọn đối tượng">
                  <Option value="REQUESTER">REQUESTER (Người tạo phiếu)</Option>
                  <Option value="CURRENT_ASSIGNEES">CURRENT_ASSIGNEES (Người đang chờ duyệt)</Option>
                  <Option value="WATCHERS">WATCHERS (Toàn bộ người theo dõi)</Option>
                  <Option value="SPECIFIC_ROLE">SPECIFIC_ROLE (Theo Vai trò)</Option>
                  <Option value="SPECIFIC_USER">SPECIFIC_USER (Người dùng cụ thể)</Option>
                </Select>
              </Form.Item>

              <Form.Item name="RecipientValue" label="Giá trị đối tượng (Nếu là Role / User)">
                <Input placeholder="RoleCode (VD: CFO) hoặc UserID" />
              </Form.Item>
            </div>

            <Form.Item
              name="TemplateCode"
              label="Mẫu tin nhắn áp dụng (Template)"
              rules={[{ required: true, message: 'Chọn mẫu tin nhắn' }]}
            >
              <Select placeholder="Chọn mẫu tin nhắn">
                {templates.map((t) => (
                  <Option key={t.TemplateCode} value={t.TemplateCode}>
                    [{t.Channel}] {t.TemplateName} ({t.TemplateCode})
                  </Option>
                ))}
              </Select>
            </Form.Item>

            <Button type="primary" htmlType="submit" icon={<PlusOutlined />} block>
              Thêm Quy tắc vào Scheme
            </Button>
          </Form>
        </Card>

        <Divider>Danh sách Quy tắc hiện hành</Divider>

        <Table
          dataSource={schemeRules}
          columns={drawerRuleColumns}
          rowKey="id"
          loading={loadingRules}
          pagination={false}
          size="small"
        />
      </Drawer>
    </div>
  );
}
