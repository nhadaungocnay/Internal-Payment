'use client';

import { ApprovalTreeManagerPage } from '../components/ApprovalTreeManagerPage';

export default function AccountingApprovalTreePage() {
  return (
    <ApprovalTreeManagerPage
      treeType="ACCOUNTING_COST"
      heading="Cây phê duyệt chi phí Kế toán (Accounting Cost Trees)"
      subheading="Quản lý sơ đồ và phân cấp phê duyệt chi phí của bộ phận kế toán"
      editTitle="Thiết kế Cây Phê duyệt Chi phí Kế toán"
      createTitle="Tạo mới Cây Phê duyệt Chi phí Kế toán"
      namePlaceholder="VD: Cây duyệt chi phí Kế toán"
    />
  );
}
