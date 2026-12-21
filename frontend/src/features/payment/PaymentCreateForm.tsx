'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import Button from 'antd/es/button';
import Checkbox from 'antd/es/checkbox';
import Card from 'antd/es/card';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import { SendOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter, useSearchParams } from 'next/navigation';
import { PaymentBehavior, DocumentOption, BudgetPeriodOption } from './types';
import { DetailsEditor } from './components/DetailsEditor';
import { BudgetDryRunHint } from '@/components/shared/BudgetDryRunHint';
import { ContractInstallmentFields } from './components/fields/ContractInstallmentFields';
import { OneOffPurchaseFields } from './components/fields/OneOffPurchaseFields';
import { AdvanceClearingFields } from './components/fields/AdvanceClearingFields';
import { DirectExpenseFields } from './components/fields/DirectExpenseFields';

interface TxTypeOption {
  id: string;
  TargetEntity?: string;
  TransactionTypeCode?: string;
  TransactionTypeName?: string;
  Name?: string;
  PaymentBehavior?: string;
  AllowAdvanceClearing?: boolean;
  Active?: boolean;
}

interface ApprovalTreeOption {
  id: string;
  TreeName?: string;
  Name?: string;
}

interface EmployeeOption {
  id: string;
  EmployeeName?: string;
  Name?: string;
}

const makeIdempotencyKey = () =>
  `${Math.random().toString(36).substring(2)}${Date.now().toString(36)}`;

/**
 * Dynamic Payment Creation Form (TASK-PAY-UI).
 * Renders the fields depending on the selected PaymentType (requirement §3B).
 * Supports Quick Action: `?type=..&requestId=..` / `?advanceId=..` auto-fill.
 */
export function PaymentCreateForm({
  isEditMode = false,
  paymentId,
  initialData,
  onCancel,
  onSuccess,
}: {
  isEditMode?: boolean;
  paymentId?: string;
  initialData?: any;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialType = (searchParams?.get('type') as PaymentBehavior) || undefined;
  const [form] = Form.useForm();
  const user = useAuthStore(state => state.user);

  const [paymentType, setPaymentType] = useState<PaymentBehavior | undefined>(initialType);
  const [txTypes, setTxTypes] = useState<TxTypeOption[]>([]);
  const [requests, setRequests] = useState<DocumentOption[]>([]);
  const [openAdvances, setOpenAdvances] = useState<DocumentOption[]>([]);
  const [approvalTrees, setApprovalTrees] = useState<ApprovalTreeOption[]>([]);
  const [budgetPeriods, setBudgetPeriods] = useState<BudgetPeriodOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [expenses, setExpenses] = useState<{ id: string; ExpenseName?: string; Name?: string }[]>([]);

  const [loading, setLoading] = useState(false);

  // ---- Auto-fill RequesterID ----
  useEffect(() => {
    if (!form.getFieldValue('RequesterID') && user?.employeeId && employees.length > 0) {
      if (employees.some(e => e.id === user.employeeId)) {
        form.setFieldsValue({ RequesterID: user.employeeId });
      }
    }
  }, [user, employees, form]);

  // Generated once on mount; reused across retries so a double-click on Save
  // after a network failure does not create two payments.
  const idempotencyKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = makeIdempotencyKey();
    }
  }, []);

  // ---- Lookups ----
  const fetchLookups = async () => {
    try {
      const [txRes, treeRes, empRes, expRes, reqRes] = await Promise.all([
        api.get('/v1/transaction-types?Active=true&TargetEntity=Payment'),
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false'),
        api.get('/org/employees', { params: { active: true } }),
        api.get('/expense/items?withDeleted=true'),
        api.get('/v1/requests?limit=100'),
      ]);
      const txList: TxTypeOption[] = txRes.data || [];
      setTxTypes(
        txList.filter(
          (t) =>
            (t.TargetEntity === 'Payment' ||
              t.TargetEntity === 'PaymentRequest') &&
            t.Active !== false,
        ),
      );
      setApprovalTrees(treeRes.data?.data || treeRes.data || []);
      setEmployees(empRes.data?.items || empRes.data || []);
      setExpenses(expRes.data || []);
      setRequests(reqRes.data?.data || reqRes.data || []);
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải dữ liệu danh mục');
    }
  };

  const onApprovalTreeChange = async (treeId: string) => {
    form.setFieldsValue({ BudgetPeriodID: undefined });
    setBudgetPeriods([]);
    
    const selectedTree = approvalTrees.find(t => t.id === treeId) as any;
    if (selectedTree?.PaymentAccountantID) {
      form.setFieldsValue({ AccountantID: selectedTree.PaymentAccountantID });
    }

    if (!treeId) return;
    try {
      const res = await api.get(`/v1/budgets/periods?active=true&approvalTreeId=${treeId}`);
      setBudgetPeriods(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch {
      message.error('Lỗi khi tải danh sách ngân sách cho cây phê duyệt này');
    }
  };

  // ---- Map Initial Data for Edit Mode ----
  useEffect(() => {
    if (isEditMode && initialData) {
      const normalizedDetails = (initialData.Details || []).map((d: any) => ({
        ExpenseID: d.ExpenseID || d.Expense?.id,
        Description: d.Description || '',
        EmployeeAmount: Number(d.EmployeeAmount) || 0,
      }));

      form.setFieldsValue({
        Title: initialData.Title,
        TransactionTypeID: initialData.TransactionNode?.TransactionTypeID,
        ApprovalTreeID: initialData.TransactionNode?.ApprovalTreeID,
        RequesterID: initialData.RequesterID,
        AccountantID: initialData.AccountantID,
        BudgetPeriodID: initialData.BudgetPeriodID,
        Description: initialData.Description,
        IsAdvanceClearing: initialData.AdvanceClearingTransaction,
        Details: normalizedDetails.length ? normalizedDetails : [{}],
      });
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPaymentType(initialData.PaymentType);
      if (initialData.TransactionNode?.ApprovalTreeID) {
        onApprovalTreeChange(initialData.TransactionNode.ApprovalTreeID);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, initialData, form]);

  const requesterId = Form.useWatch('RequesterID', form);

  // ---- BUGFIX: Auto-clear Advances when requesterId changes ----
  const prevRequesterIdRef = useRef<string | undefined>(requesterId);
  useEffect(() => {
    if (prevRequesterIdRef.current !== requesterId) {
      if (prevRequesterIdRef.current !== undefined) {
        form.setFieldsValue({ Advances: [] });
      }
      prevRequesterIdRef.current = requesterId;
    }
  }, [requesterId, form]);

  const fetchUnclearedAdvances = async (rId?: string) => {
    const filterRequesterId = rId || requesterId;
    if (!filterRequesterId) {
      setOpenAdvances([]);
      return;
    }
    try {
      const res = await api.get(`/v1/advance?uncleared=true&requesterId=${filterRequesterId}&limit=50`);
      setOpenAdvances(res.data?.data || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const watchedBudgetPeriodId = Form.useWatch('BudgetPeriodID', form);
  const watchedDetails = Form.useWatch('Details', form);
  const detailsTotal = useMemo(
    () =>
      (Array.isArray(watchedDetails) ? watchedDetails : []).reduce(
        (sum: number, d: any) => sum + (Number(d?.EmployeeAmount) || 0),
        0,
      ),
    [watchedDetails],
  );
  const txTypeId = Form.useWatch('TransactionTypeID', form);
  const isAdvanceClearing = Form.useWatch('IsAdvanceClearing', form);

  const selectedTxType = useMemo(() => {
    return txTypes.find((t) => t.id === txTypeId);
  }, [txTypeId, txTypes]);

  useEffect(() => {
    if (!selectedTxType) {
      if (!isEditMode) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPaymentType(undefined);
        form.setFieldsValue({ PaymentType: undefined });
      }
      return;
    }

    const behavior = selectedTxType.PaymentBehavior;
    if (!behavior) {
      setPaymentType(undefined);
      message.warning('Loại chứng từ chưa được thiết lập PaymentBehavior');
    } else {
      setPaymentType(behavior as any);
    }
    form.setFieldsValue({ PaymentType: behavior });

    if (selectedTxType.AllowAdvanceClearing && isAdvanceClearing) {
      void fetchUnclearedAdvances(requesterId);
    } else {
      setOpenAdvances([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTxType, isAdvanceClearing, requesterId, form, isEditMode]);

  // ---- Quick Action auto-fill ----
  useEffect(() => {
    // Defer out of the synchronous effect body so the setState calls inside the
    // async lookups do not trigger the react-hooks/set-state-in-effect rule.
    const timer = setTimeout(() => {
      void fetchLookups();
      const type = (searchParams?.get('type') as PaymentBehavior) || null;
      const requestId = searchParams?.get('requestId');
      const advanceId = searchParams?.get('advanceId');

      if (type) {
        form.setFieldsValue({ PaymentType: type });
      }
      if (requestId) {
        void api
          .get(`/v1/requests/${requestId}`)
          .then((res) => {
            const req = res.data?.data || res.data;
            form.setFieldsValue({
              Title:
                form.getFieldValue('Title') ||
                `Thanh toán cho tờ trình ${req?.TransactionNode?.TransactionSEQ}`,
              Requests: [req?.id].filter(Boolean),
            });
          })
          .catch(() => undefined);
      }
      if (advanceId) {
        form.setFieldsValue({ Advances: [advanceId] });
      }
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const details = (values.Details || [])
        .map((d: { Description?: string; ExpenseID?: string; EmployeeAmount?: number }) => ({
          ExpenseID: d.ExpenseID,
          Description: d.Description,
          EmployeeAmount: Number(d.EmployeeAmount) || 0,
        }))
        .filter((d: { EmployeeAmount: number }) => d.EmployeeAmount > 0);

      const payload: Record<string, unknown> = {
        PaymentType: values.PaymentType,
        Title: values.Title,
        TransactionTypeID: values.TransactionTypeID,
        ApprovalTreeID: values.ApprovalTreeID,
        RequesterID: values.RequesterID,
        AccountantID: values.AccountantID,
        BudgetPeriodID: values.BudgetPeriodID,
        Description: values.Description,
        Details: details,
        ...(values.RequestID ? { RequestID: values.RequestID } : {}),
        ...(Array.isArray(values.Requests) && values.Requests.length
          ? { Requests: values.Requests.map((r: string) => ({ RequestID: r })) }
          : {}),
        ...(Array.isArray(values.Advances) && values.Advances.length
          ? { Advances: values.Advances.map((a: string) => ({ AdvanceID: a })) }
          : {}),
      };

      if (isEditMode && paymentId) {
        await api.put(`/v1/payments/${paymentId}`, payload);
        message.success('Cập nhật thành công');
        if (onSuccess) {
          onSuccess();
        } else {
          router.push(`/payment/${paymentId}`);
        }
      } else {
        const res = await api.post('/v1/payments', payload, {
          headers: { 'Idempotency-Key': idempotencyKeyRef.current || makeIdempotencyKey() },
        });
        const createdData = res.data?.data || res.data;
        const target = createdData?.TransactionNode?.TransactionSEQ || createdData?.id;

        message.success('Đã lưu nháp Phiếu thanh toán thành công');

        if (target) router.push(`/payment/${target}`);
        else router.push('/payment');
      }
    } catch (err) {
      const e = err as {
        errorFields?: unknown;
        response?: { data?: { message?: string } };
      };
      if (e?.errorFields) return;
      message.error(e?.response?.data?.message || 'Có lỗi khi lưu Thanh toán');
    } finally {
      setLoading(false);
    }
  };

  const TypeFields = useMemo(() => {
    if (!paymentType) return null;
    const BEHAVIOR_COMPONENTS: Record<string, React.ReactNode> = {
      CONTRACT_FROM_REQUEST: <ContractInstallmentFields requests={requests} />,
      ONE_OFF_PURCHASE: <OneOffPurchaseFields requests={requests} />,
      CONTRACT_DIRECT: <DirectExpenseFields />,
      DIRECT_EXPENSE: <DirectExpenseFields />,
    };
    return BEHAVIOR_COMPONENTS[paymentType] ?? <DirectExpenseFields />;
  }, [paymentType, requests, openAdvances]);

  return (
    <div className={isEditMode ? "w-full" : "flex flex-col h-[calc(100vh-120px)] max-w-7xl mx-auto overflow-hidden"}>
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={isEditMode ? onCancel : () => router.push('/payment')}
          />
          <h1 className="text-2xl font-semibold">
            {isEditMode ? 'Chỉnh sửa Phiếu thanh toán' : 'Tạo mới Phiếu Thanh toán'}
          </h1>
        </Space>
      </div>

      <div className={!isEditMode ? "flex-1 overflow-y-auto pr-2 custom-scrollbar pb-4" : "pb-4"}>
        <Form
          form={form}
          layout="vertical"
          initialValues={{ Details: [{}], PaymentType: initialType }}
          onValuesChange={(changed) => {
            if ('PaymentType' in changed) setPaymentType(changed.PaymentType as PaymentBehavior);
          }}
        >
        <Card title="Thông tin chung" className="mb-6 shadow-sm">
          <Row gutter={24}>
            <Form.Item name="PaymentType" hidden={true} initialValue={initialType}>
              <Input />
            </Form.Item>

            <Col span={24}>
              <Form.Item name="Title" label="Tiêu đề" rules={[{ required: true }]}>
                <Input placeholder="Vd: Thanh toán tiền mua thiết bị..." />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item name="TransactionTypeID" label="Loại chứng từ" rules={[{ required: true }]}>
                <Select
                  placeholder="Chọn loại chứng từ"
                  showSearch
                  optionFilterProp="label"
                  options={txTypes.map((t) => ({
                    value: t.id,
                    label: t.TransactionTypeName || t.Name,
                  }))}
                />
              </Form.Item>
              {selectedTxType?.AllowAdvanceClearing && (
                <Form.Item name="IsAdvanceClearing" valuePropName="checked" style={{ marginBottom: 12 }}>
                  <Checkbox>Cấn trừ tiền tạm ứng (Thanh toán hoàn ứng)</Checkbox>
                </Form.Item>
              )}
            </Col>
            <Col span={12}>
              <Form.Item name="RequesterID" label="Người đề nghị">
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn người đề nghị"
                  options={employees.map((e) => ({
                    value: e.id,
                    label: e.EmployeeName || e.Name,
                  }))}
                />
              </Form.Item>
            </Col>

            {TypeFields && paymentType !== PaymentBehavior.DIRECT_EXPENSE && (
              <Col span={24}>
                <Card type="inner" title="Nguồn gốc" size="small" className="mb-4">
                  {TypeFields}
                </Card>
              </Col>
            )}

            <Col span={12}>
              <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true }]}>
                <Select
                  placeholder="Chọn cây phê duyệt"
                  showSearch
                  optionFilterProp="label"
                  onChange={onApprovalTreeChange}
                  options={approvalTrees.map((t) => ({
                    value: t.id,
                    label: t.TreeName || t.Name,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="BudgetPeriodID" label="Nguồn ngân sách">
                <Select
                  placeholder="Chọn kỳ ngân sách"
                  showSearch
                  optionFilterProp="label"
                  options={budgetPeriods.map((bp) => ({
                    value: bp.id,
                    label: `${bp.Period?.PeriodName || ''} — ${bp.Budget?.BudgetName || ''}`,
                  }))}
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item name="AccountantID" label="Kế toán thanh toán">
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn kế toán"
                  options={employees.map((e) => ({
                    value: e.id,
                    label: e.EmployeeName || e.Name,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}></Col>

            <Col span={24}>
              <Form.Item name="Description" label="Diễn giải">
                <Input.TextArea rows={3} placeholder="Nhập diễn giải thanh toán..." />
              </Form.Item>
            </Col>
          </Row>
          <BudgetDryRunHint
            budgetPeriodId={watchedBudgetPeriodId}
            amount={detailsTotal}
          />
        </Card>

        <Card title="Chi tiết thanh toán" className="shadow-sm">
          <DetailsEditor expenses={expenses} />
        </Card>
      </Form>
      </div>

      {/* Bottom Actions Bar */}
      <div className={`flex justify-end items-center border-t pt-4 ${!isEditMode ? 'bg-[#f8fafc]' : ''} flex-shrink-0 pr-2 mt-4`}>
        <Space>
          <Button onClick={isEditMode ? onCancel : () => router.push('/payment')}>
            {isEditMode ? 'Hủy' : 'Hủy bỏ'}
          </Button>
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={onSave}
            loading={loading}
          >
            {isEditMode ? 'Lưu thay đổi' : 'Lưu & Xem chi tiết'}
          </Button>
        </Space>
      </div>
    </div>
  );
}