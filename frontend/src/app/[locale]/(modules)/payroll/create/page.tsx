'use client';

import React, { useEffect, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Button from 'antd/es/button';
import Card from 'antd/es/card';
import Space from 'antd/es/space';
import Table from 'antd/es/table';
import Select from 'antd/es/select';
import InputNumber from 'antd/es/input-number';
import Modal from 'antd/es/modal';
import Upload from 'antd/es/upload';
import { message } from '@/lib/feedback';
import Tag from 'antd/es/tag';
import Alert from 'antd/es/alert';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import {
  FileTextOutlined,
  PlusOutlined,
  DeleteOutlined,
  UploadOutlined,
  DownloadOutlined,
  SaveOutlined,
  ArrowLeftOutlined,
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { numberToWords } from '@/utils/numberToWords';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

interface DetailRow {
  key: string;
  SortOrder: number;
  Description: string;
  BudgetPeriodID: string;
  BudgetPeriodName?: string;
  Amount: number;
  warning?: boolean;
  warningMessage?: string;
}

export default function PayrollCreatePage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const { formatCurrency } = useSystemFormatter();

  const [saving, setSaving] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);
  const [details, setDetails] = useState<DetailRow[]>([]);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<any[]>([]);

  useEffect(() => {
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const [empRes, treeRes, bpRes] = await Promise.all([
        api.get('/org/employees'),
        api.get('/approval/trees'),
        api.get('/v1/budgets/periods'),
      ]);
      setEmployees(empRes.data?.data || empRes.data || []);
      setApprovalTrees(treeRes.data?.data || treeRes.data || []);
      const periods = bpRes.data?.data || bpRes.data || [];
      setBudgetPeriods(periods.filter((p: any) => p.Active !== false));
    } catch {
      message.error('Lỗi khi tải danh mục dữ liệu khởi tạo');
    }
  };

  const calculateTotalAmount = () => {
    return details.reduce((sum, d) => sum + (Number(d.Amount) || 0), 0);
  };

  const handleAddDetail = () => {
    const newRow: DetailRow = {
      key: `row-${Date.now()}-${details.length}`,
      SortOrder: details.length + 1,
      Description: '',
      BudgetPeriodID: '',
      Amount: 0,
    };
    setDetails([...details, newRow]);
  };

  const handleRemoveDetail = (key: string) => {
    const filtered = details.filter((d) => d.key !== key);
    // Re-index SortOrder
    const reindexed = filtered.map((d, index) => ({
      ...d,
      SortOrder: index + 1,
    }));
    setDetails(reindexed);
  };

  const handleDetailChange = (key: string, field: string, value: any) => {
    setDetails((prev) =>
      prev.map((d) => {
        if (d.key === key) {
          const updated = { ...d, [field]: value };
          if (field === 'BudgetPeriodID') {
            const bp = budgetPeriods.find((p) => p.id === value);
            updated.BudgetPeriodName =
              bp?.BudgetPeriodName ||
              `${bp?.Budget?.BudgetName || ''} - ${bp?.Period?.PeriodName || ''}`;
          }
          return updated;
        }
        return d;
      }),
    );
  };

  const handleExportTemplate = async () => {
    try {
      const res = await api.get('/v1/payroll/export-template', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Mau_Phan_Bo_Luong.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      message.success('Đã tải file mẫu thành công');
    } catch {
      message.error('Lỗi khi tải file mẫu');
    }
  };

  const handleUploadExcel = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      setImporting(true);
      setImportErrors([]);
      const res = await api.post('/v1/payroll/import-excel', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.statusCode === 200) {
        const { rows, errors } = res.data.data;
        if (errors && errors.length > 0) {
          setImportErrors(errors);
        }

        const newDetails: DetailRow[] = (rows || []).map(
          (r: any, index: number) => ({
            key: `import-${index}-${Date.now()}`,
            SortOrder: r.SortOrder || index + 1,
            Description: r.Description || '',
            BudgetPeriodID: r.BudgetPeriodID || '',
            BudgetPeriodName: r.BudgetPeriodName || '',
            Amount: Number(r.Amount) || 0,
            warning: r.warning,
            warningMessage: r.warningMessage,
          }),
        );

        setDetails(newDetails);
        message.success(
          `Đã nạp ${newDetails.length} dòng phân bổ từ file Excel`,
        );
        setIsImportModalOpen(false);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Lỗi khi import file Excel');
    } finally {
      setImporting(false);
    }
    return false;
  };

  const handleSubmit = async (values: any) => {
    if (details.length === 0) {
      message.warning('Vui lòng thêm ít nhất một dòng phân bổ ngân sách lương');
      return;
    }

    const invalidRow = details.find(
      (d) => !d.Description || !d.BudgetPeriodID || !d.Amount || d.Amount <= 0,
    );
    if (invalidRow) {
      message.error(
        'Vui lòng điền đầy đủ Nội dung, Kỳ ngân sách và Số tiền (>0) cho tất cả các dòng',
      );
      return;
    }

    try {
      setSaving(true);
      const payload = {
        Title: values.Title,
        Description: values.Description,
        RequesterID: values.RequesterID,
        ApprovalTreeID: values.ApprovalTreeID,
        Details: details.map((d) => ({
          Description: d.Description,
          BudgetPeriodID: d.BudgetPeriodID,
          Amount: d.Amount,
          SortOrder: d.SortOrder,
        })),
      };

      const res = await api.post('/v1/payroll', payload);
      const createdData = res.data?.data || res.data;
      const target = createdData?.TransactionNode?.TransactionSEQ || createdData?.id;
      message.success('Tạo phiếu lương thành công');
      if (target) router.push(`/payroll/${target}`);
      else router.push('/payroll');
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Lỗi khi lưu phiếu lương',
      );
    } finally {
      setSaving(false);
    }
  };

  const totalAmount = calculateTotalAmount();
  const totalAmountText = numberToWords(totalAmount);

  const detailColumns = [
    {
      title: 'STT',
      dataIndex: 'SortOrder',
      key: 'SortOrder',
      width: 65,
      align: 'center' as const,
      render: (val: number) => <strong>{val}</strong>,
    },
    {
      title: 'Nội dung chi lương',
      dataIndex: 'Description',
      key: 'Description',
      width: '28%',
      render: (text: string, record: DetailRow) => (
        <div>
          <Input
            placeholder="Ví dụ: Lương IT tháng 8..."
            value={text}
            onChange={(e) =>
              handleDetailChange(record.key, 'Description', e.target.value)
            }
          />
          {record.warning && (
            <div style={{ marginTop: 4 }}>
              <Tag color="orange">{record.warningMessage}</Tag>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Kỳ ngân sách chi trả',
      dataIndex: 'BudgetPeriodID',
      key: 'BudgetPeriodID',
      width: '35%',
      render: (val: string, record: DetailRow) => (
        <Select
          style={{ width: '100%' }}
          placeholder="Chọn kỳ ngân sách..."
          showSearch
          optionFilterProp="label"
          value={val || undefined}
          onChange={(newVal) =>
            handleDetailChange(record.key, 'BudgetPeriodID', newVal)
          }
          options={budgetPeriods.map((bp) => ({
            label: `${bp.BudgetPeriodCode ? `[${bp.BudgetPeriodCode}] ` : ''}${bp.BudgetPeriodName || `${bp.Budget?.BudgetName} - ${bp.Period?.PeriodName}`}`,
            value: bp.id,
          }))}
        />
      ),
    },
    {
      title: 'Số tiền (VNĐ)',
      dataIndex: 'Amount',
      key: 'Amount',
      width: '22%',
      render: (val: number, record: DetailRow) => (
        <InputNumber
          style={{ width: '100%' }}
          min={0}
          step={1000000}
          formatter={(value) =>
            `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
          }
          parser={(value) =>
            Number(value?.replace(/\$\s?|(,*)/g, '') || 0) as any
          }
          value={val}
          onChange={(newVal) =>
            handleDetailChange(record.key, 'Amount', newVal || 0)
          }
        />
      ),
    },
    {
      title: 'Trạng thái NS',
      key: 'budgetTag',
      width: 130,
      align: 'center' as const,
      render: () => <Tag color="default">Chưa kiểm tra</Tag>,
    },
    {
      title: '',
      key: 'actions',
      width: 50,
      align: 'center' as const,
      render: (_: any, record: DetailRow) => (
        <Button
          type="text"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleRemoveDetail(record.key)}
        />
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => router.push('/payroll')}
          >
            Quay lại danh sách
          </Button>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            Tạo mới Phiếu Chi Lương
          </h2>
        </Space>
      </div>

      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Row gutter={24}>
          <Col xs={24} lg={16}>
            {/* Master Card */}
            <CollapsibleCard
              title="Thông tin Phiếu Lương (Master)"
              icon={<FileTextOutlined />}
              defaultOpen={true}
            >
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item
                    name="Title"
                    label="Tiêu đề kỳ lương"
                    rules={[
                      {
                        required: true,
                        message: 'Vui lòng nhập tiêu đề kỳ lương',
                      },
                    ]}
                  >
                    <Input placeholder="Ví dụ: Bảng thanh toán lương Tháng 08/2026" />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item name="RequesterID" label="Người đề nghị (HR/Owner)">
                    <Select
                      placeholder="Chọn nhân viên lập đề xuất..."
                      showSearch
                      allowClear
                      optionFilterProp="label"
                      options={employees.map((e) => ({
                        label: `${e.EmployeeName || e.FullName} (${e.EmployeeCode || ''})`,
                        value: e.id,
                      }))}
                    />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item
                    name="ApprovalTreeID"
                    label="Cây phê duyệt áp dụng"
                  >
                    <Select
                      placeholder="Chọn quy trình phê duyệt..."
                      allowClear
                      options={approvalTrees.map((t) => ({
                        label: t.TreeName,
                        value: t.id,
                      }))}
                    />
                  </Form.Item>
                </Col>

                <Col span={24}>
                  <Form.Item name="Description" label="Mô tả / Ghi chú">
                    <Input.TextArea
                      rows={3}
                      placeholder="Ghi chú chi tiết kỳ lương..."
                    />
                  </Form.Item>
                </Col>

                <Col span={24}>
                  <div
                    style={{
                      background: '#f6ffed',
                      border: '1px solid #b7eb8f',
                      padding: '12px 16px',
                      borderRadius: 8,
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ fontSize: 13, color: '#389e0d' }}>
                      Tổng tiền chi lương:
                    </div>
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        color: '#135200',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCurrency(totalAmount)}
                    </div>
                    {totalAmount > 0 && (
                      <div
                        style={{
                          fontSize: 13,
                          fontStyle: 'italic',
                          color: '#52c41a',
                          marginTop: 4,
                        }}
                      >
                        (Bằng chữ: {totalAmountText} đồng)
                      </div>
                    )}
                  </div>
                </Col>
              </Row>
            </CollapsibleCard>

            {/* Detail Table Card */}
            <div style={{ marginTop: 16 }}>
              <CollapsibleCard
                title={`Phân bổ Ngân sách Chi lương (${details.length} dòng)`}
                icon={<FileTextOutlined />}
                defaultOpen={true}
                extra={
                  <Space>
                    <Button
                      icon={<DownloadOutlined />}
                      size="small"
                      onClick={handleExportTemplate}
                    >
                      Tải mẫu Excel
                    </Button>
                    <Button
                      icon={<UploadOutlined />}
                      size="small"
                      onClick={() => setIsImportModalOpen(true)}
                    >
                      Import Excel
                    </Button>
                    <Button
                      type="dashed"
                      size="small"
                      icon={<PlusOutlined />}
                      onClick={handleAddDetail}
                    >
                      Thêm dòng
                    </Button>
                  </Space>
                }
              >
                <Table
                  rowKey="key"
                  columns={detailColumns}
                  dataSource={details}
                  pagination={false}
                  locale={{
                    emptyText:
                      'Chưa có dòng phân bổ lương nào. Bấm "Thêm dòng" hoặc "Import Excel" để bắt đầu.',
                  }}
                  summary={() => (
                    <Table.Summary fixed>
                      <Table.Summary.Row style={{ background: '#fafafa' }}>
                        <Table.Summary.Cell index={0} colSpan={3} align="right">
                          <strong>Tổng cộng:</strong>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={1}>
                          <strong
                            style={{
                              color: '#0958d9',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {formatCurrency(totalAmount)}
                          </strong>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={2} colSpan={2} />
                      </Table.Summary.Row>
                    </Table.Summary>
                  )}
                />
              </CollapsibleCard>
            </div>
          </Col>

          {/* Right Action Column */}
          <Col xs={24} lg={8}>
            <Card title="Hành động" variant="borderless">
              <p style={{ color: '#8c8c8c', fontSize: 13 }}>
                Phiếu lương sau khi tạo sẽ được lưu ở trạng thái <strong>Nháp (Draft)</strong>. Bạn có thể kiểm tra ngân sách và gửi duyệt trên màn hình chi tiết.
              </p>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                loading={saving}
                block
                size="large"
              >
                Lưu phiếu lương (Draft)
              </Button>
            </Card>
          </Col>
        </Row>
      </Form>

      {/* Modal Import Excel */}
      <Modal
        title="Import phân bổ chi lương từ Excel"
        open={isImportModalOpen}
        onCancel={() => setIsImportModalOpen(false)}
        footer={null}
      >
        <div style={{ marginBottom: 16 }}>
          <Alert
            message="Quy tắc Import Excel (Tối đa 1000 dòng)"
            description={
              <div>
                - Sheet 1: <code>PhanBoLuong</code> (STT, Nội dung, Mã Kỳ Ngân Sách, Tên Kỳ, Số tiền, Ghi chú).<br />
                - Sheet 2: <code>DanhSachKyNganSach</code> (Mã, Tên, Phòng Ban để tra cứu).<br />
                - Hệ thống sẽ so khớp theo Mã Kỳ Ngân Sách.
              </div>
            }
            type="info"
            showIcon
          />
        </div>

        {importErrors.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <Alert
              message={`Tìm thấy ${importErrors.length} lỗi trong file`}
              description={
                <ul style={{ paddingLeft: 20, margin: 0, maxHeight: 120, overflowY: 'auto' }}>
                  {importErrors.map((err, i) => (
                    <li key={i}>
                      Dòng {err.row}: {err.message}
                    </li>
                  ))}
                </ul>
              }
              type="error"
              showIcon
            />
          </div>
        )}

        <Upload.Dragger
          accept=".xlsx, .xls"
          beforeUpload={handleUploadExcel}
          showUploadList={false}
          disabled={importing}
        >
          <p className="ant-upload-drag-icon">
            <UploadOutlined style={{ fontSize: 36, color: '#1677ff' }} />
          </p>
          <p className="ant-upload-text">
            Kéo thả hoặc bấm để chọn file Excel (.xlsx)
          </p>
          <p className="ant-upload-hint">
            Hệ thống hỗ trợ nạp tối đa 1000 dòng phân bổ lương cho mỗi phiếu.
          </p>
        </Upload.Dragger>
      </Modal>
    </div>
  );
}
