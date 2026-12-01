import { BudgetBucketStage } from '../../entities/workflow/WorkflowStatus.entity';

export interface WorkflowV2StatusDef {
  StatusCode: string;
  StatusName: string;
  SemanticStage: BudgetBucketStage;
  IsInitial: boolean;
  IsFinal: boolean;
}

export interface WorkflowV2TransitionDef {
  from: string;
  to: string;
  action: string;
}

export interface WorkflowV2Template {
  code: string;
  name: string;
  module:
    | 'REQUEST'
    | 'PAYMENT'
    | 'ADVANCE'
    | 'PAYROLL'
    | 'BUDGET_CHANGE'
    | 'BUDGET_TRANSFER';
  statuses: WorkflowV2StatusDef[];
  transitions: WorkflowV2TransitionDef[];
}

export const WORKFLOW_V2_TEMPLATES: WorkflowV2Template[] = [
  {
    code: 'WF_V2_REQUEST',
    name: 'Quy trình Tờ trình (5-Bucket)',
    module: 'REQUEST',
    statuses: [
      { StatusCode: 'DRAFT', StatusName: 'Nháp', SemanticStage: 'AVAILABLE', IsInitial: true, IsFinal: false },
      { StatusCode: 'PENDING', StatusName: 'Chờ duyệt', SemanticStage: 'RESERVED', IsInitial: false, IsFinal: false },
      { StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'AVAILABLE', IsInitial: false, IsFinal: true },
    ],
    transitions: [
      { from: 'DRAFT', to: 'PENDING', action: 'SUBMIT' },
      { from: 'PENDING', to: 'REJECTED', action: 'REJECT' },
    ],
  },
  {
    code: 'WF_V2_PAYMENT',
    name: 'Quy trình Thanh toán (5-Bucket)',
    module: 'PAYMENT',
    statuses: [
      { StatusCode: 'DRAFT', StatusName: 'Nháp', SemanticStage: 'AVAILABLE', IsInitial: true, IsFinal: false },
      { StatusCode: 'IN_REVIEW', StatusName: 'Chờ duyệt', SemanticStage: 'PAYABLE', IsInitial: false, IsFinal: false },
      { StatusCode: 'APPROVED', StatusName: 'Đã duyệt', SemanticStage: 'COMMITTED', IsInitial: false, IsFinal: true },
      { StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'AVAILABLE', IsInitial: false, IsFinal: true },
    ],
    transitions: [
      { from: 'DRAFT', to: 'IN_REVIEW', action: 'SUBMIT' },
      { from: 'IN_REVIEW', to: 'APPROVED', action: 'APPROVE' },
      { from: 'IN_REVIEW', to: 'REJECTED', action: 'REJECT' },
    ],
  },
  {
    code: 'WF_V2_ADVANCE',
    name: 'Quy trình Tạm ứng (5-Bucket)',
    module: 'ADVANCE',
    statuses: [
      { StatusCode: 'DRAFT', StatusName: 'Nháp', SemanticStage: 'AVAILABLE', IsInitial: true, IsFinal: false },
      { StatusCode: 'IN_REVIEW', StatusName: 'Chờ duyệt', SemanticStage: 'PAYABLE', IsInitial: false, IsFinal: false },
      { StatusCode: 'DISBURSED', StatusName: 'Đã giải ngân', SemanticStage: 'ADVANCED', IsInitial: false, IsFinal: true },
      { StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'AVAILABLE', IsInitial: false, IsFinal: true },
    ],
    transitions: [
      { from: 'DRAFT', to: 'IN_REVIEW', action: 'SUBMIT' },
      { from: 'IN_REVIEW', to: 'DISBURSED', action: 'DISBURSE' },
      { from: 'IN_REVIEW', to: 'REJECTED', action: 'REJECT' },
    ],
  },
  {
    code: 'WF_V2_PAYROLL',
    name: 'Quy trình Bảng lương (5-Bucket)',
    module: 'PAYROLL',
    statuses: [
      { StatusCode: 'DRAFT', StatusName: 'Nháp', SemanticStage: 'AVAILABLE', IsInitial: true, IsFinal: false },
      { StatusCode: 'IN_REVIEW', StatusName: 'Chờ duyệt', SemanticStage: 'PAYABLE', IsInitial: false, IsFinal: false },
      { StatusCode: 'REWORK', StatusName: 'Trả về sửa', SemanticStage: 'AVAILABLE', IsInitial: false, IsFinal: false },
      { StatusCode: 'APPROVED', StatusName: 'Đã duyệt', SemanticStage: 'COMMITTED', IsInitial: false, IsFinal: true },
    ],
    transitions: [
      { from: 'DRAFT', to: 'IN_REVIEW', action: 'SUBMIT' },
      { from: 'IN_REVIEW', to: 'REWORK', action: 'REWORK' },
      { from: 'IN_REVIEW', to: 'APPROVED', action: 'APPROVE' },
    ],
  },
  {
    code: 'WF_V2_BUDGET_CHANGE',
    name: 'Quy trình Điều chỉnh Ngân sách (5-Bucket)',
    module: 'BUDGET_CHANGE',
    statuses: [
      { StatusCode: 'DRAFT', StatusName: 'Nháp', SemanticStage: 'AVAILABLE', IsInitial: true, IsFinal: false },
      { StatusCode: 'IN_REVIEW', StatusName: 'Chờ duyệt', SemanticStage: 'PAYABLE', IsInitial: false, IsFinal: false },
      { StatusCode: 'APPROVED', StatusName: 'Đã duyệt', SemanticStage: 'COMMITTED', IsInitial: false, IsFinal: true },
      { StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'AVAILABLE', IsInitial: false, IsFinal: true },
    ],
    transitions: [
      { from: 'DRAFT', to: 'IN_REVIEW', action: 'SUBMIT' },
      { from: 'IN_REVIEW', to: 'APPROVED', action: 'APPROVE' },
      { from: 'IN_REVIEW', to: 'REJECTED', action: 'REJECT' },
    ],
  },
  {
    code: 'WF_V2_BUDGET_TRANSFER',
    name: 'Quy trình Chuyển Ngân sách (5-Bucket)',
    module: 'BUDGET_TRANSFER',
    statuses: [
      { StatusCode: 'DRAFT', StatusName: 'Nháp', SemanticStage: 'AVAILABLE', IsInitial: true, IsFinal: false },
      { StatusCode: 'IN_REVIEW', StatusName: 'Chờ duyệt', SemanticStage: 'PAYABLE', IsInitial: false, IsFinal: false },
      { StatusCode: 'APPROVED', StatusName: 'Đã duyệt', SemanticStage: 'COMMITTED', IsInitial: false, IsFinal: true },
      { StatusCode: 'REJECTED', StatusName: 'Từ chối', SemanticStage: 'AVAILABLE', IsInitial: false, IsFinal: true },
    ],
    transitions: [
      { from: 'DRAFT', to: 'IN_REVIEW', action: 'SUBMIT' },
      { from: 'IN_REVIEW', to: 'APPROVED', action: 'APPROVE' },
      { from: 'IN_REVIEW', to: 'REJECTED', action: 'REJECT' },
    ],
  },
];
