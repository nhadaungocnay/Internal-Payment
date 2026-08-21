import { Injectable } from '@nestjs/common';

/**
 * Declarative Workspace Registry (DECISION-040).
 * Each manifest describes one workspace so the Admin Settings UI can render
 * a configuration tab per workspace with zero frontend code edits.
 *
 * TASK-218 will extend this service with GET/PUT /v1/workspace/settings
 * (SystemConfig persistence + dynamic status overrides). New workspaces
 * append their manifest here and are discovered automatically.
 */
const WORKSPACE_MANIFESTS = [
  {
    workspaceCode: 'REQUESTER',
    name: 'Không gian làm việc Người đề nghị',
    routePath: '/workspace/requester',
    icon: 'FileTextOutlined',
    subsystems: [
      {
        code: 'REQUESTER',
        name: 'Đề nghị của tôi',
        defaultCards: [
          {
            key: 'pendingTransactions',
            title: 'Đang chờ xử lý',
            defaultStatuses: ['AWAITING_APPROVAL', 'IN_PROGRESS'],
          },
          {
            key: 'drafts',
            title: 'Đang soạn dở',
            defaultStatuses: ['DRAFT', 'START', 'BẮT_ĐẦU_(DRAFT)'],
          },
          {
            key: 'rejected',
            title: 'Cần giải trình lại',
            defaultStatuses: ['REJECTED', 'TỪ_CHỐI'],
          },
        ],
      },
    ],
  },
  {
    workspaceCode: 'ACCOUNTANT',
    name: 'Không gian làm việc Kế toán',
    routePath: '/workspace/accountant',
    icon: 'AccountBookOutlined',
    subsystems: [
      {
        code: 'ADVANCE',
        name: 'Tạm ứng',
        defaultCards: [
          {
            key: 'pending',
            title: 'Chờ phê duyệt',
            // Matches AccountantWorkspaceService.APPROVAL_STAGE_CODES.
            defaultStatuses: [
              'AWAITING_APPROVAL',
              'WAIT_DEPT_APPROVE',
              'CHỜ_TRƯỞNG_PHÒNG_DUYỆT',
              'CHỜ_CFO_DUYỆT',
            ],
          },
          {
            key: 'disburse',
            title: 'Đang tạm ứng',
            // Matches AccountantWorkspaceService.FINAL_APPROVED_CODES.
            defaultStatuses: ['APPROVED', 'ĐÃ_DUYỆT_HOÀN_THÀNH'],
          },
        ],
      },
      {
        code: 'PAYMENT',
        name: 'Thanh toán',
        defaultCards: [
          {
            key: 'audit',
            title: 'Chờ kiểm tra hồ sơ',
            // Matches AccountantWorkspaceService.PAYMENT_AUDIT_STAGE_CODES.
            defaultStatuses: [
              'AWAITING_APPROVAL',
              'WAIT_DEPT_APPROVE',
              'CHỜ_TRƯỞNG_PHÒNG_DUYỆT',
            ],
          },
          {
            key: 'accounting',
            title: 'Chờ kế toán xử lý',
            // Matches AccountantWorkspaceService.PAYMENT_ACCOUNTING_STAGE_CODES.
            defaultStatuses: ['CHỜ_CFO_DUYỆT'],
          },
          {
            key: 'disburse',
            title: 'Chi thanh toán',
            // Matches AccountantWorkspaceService.FINAL_APPROVED_CODES.
            defaultStatuses: ['APPROVED', 'ĐÃ_DUYỆT_HOÀN_THÀNH'],
          },
        ],
      },
    ],
  },
  {
    workspaceCode: 'PURCHASING',
    name: 'Workspace Mua Hàng',
    routePath: '/workspace/purchasing',
    icon: 'ShoppingCartOutlined',
    subsystems: [
      {
        code: 'PURCHASE_REQUESTS',
        name: 'Quản lý Đơn Mua Hàng',
        defaultCards: [
          {
            key: 'pendingPurchase',
            title: 'Chờ mua hàng',
            defaultStatuses: ['AWAITING_PURCHASING'],
          },
          {
            key: 'processing',
            title: 'Đang xử lý',
            defaultStatuses: ['IN_PROGRESS', 'AWAITING_PO'],
          },
          {
            key: 'delivery',
            title: 'Chờ giao hàng & Nghiệm thu',
            defaultStatuses: ['AWAITING_DELIVERY', 'AWAITING_ACCEPTANCE'],
          },
          {
            key: 'paymentWait',
            title: 'Chờ thanh toán',
            defaultStatuses: ['AWAITING_PAYMENT'],
          },
        ],
      },
      {
        code: 'PAYMENT_TRACKING',
        name: 'Theo Dõi Tiến Độ Thanh Toán',
        defaultCards: [
          {
            key: 'draft',
            title: 'Đề nghị TT chưa gửi',
            defaultStatuses: ['START'],
          },
          {
            key: 'audit',
            title: 'Chờ kiểm tra hồ sơ',
            defaultStatuses: ['AWAITING_BUDGET_REVIEW'],
          },
          {
            key: 'approval',
            title: 'Chờ phê duyệt',
            defaultStatuses: ['AWAITING_APPROVAL'],
          },
          {
            key: 'accounting',
            title: 'Chờ kế toán xử lý',
            defaultStatuses: ['AWAITING_HARDCOPY', 'AWAITING_DISBURSEMENT'],
          },
          {
            key: 'completed',
            title: 'Đã thanh toán hoàn tất',
            defaultStatuses: ['COMPLETED', 'APPROVED'],
          },
        ],
      },
    ],
  },
];

@Injectable()
export class WorkspaceRegistryService {
  /** Manifest of every registered workspace (DECISION-040 auto-discovery). */
  getRegistry() {
    return WORKSPACE_MANIFESTS;
  }
}
