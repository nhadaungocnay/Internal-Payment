'use client';

import { ApprovalTreeManagerPage } from '../components/ApprovalTreeManagerPage';

export default function ApprovalTreePage() {
  return (
    <ApprovalTreeManagerPage
      treeType="DEPARTMENT"
      heading="Cây Phê duyệt (Approval Trees)"
      subheading="Quản lý sơ đồ và phân cấp phê duyệt các chứng từ nội bộ"
      editTitle="Thiết kế Cây Phê duyệt (v2.0)"
      createTitle="Tạo mới Cây Phê duyệt"
      namePlaceholder="VD: Cây duyệt phòng Marketing"
    />
  );
}
