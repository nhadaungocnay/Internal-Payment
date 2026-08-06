'use client';

import React from 'react';
import Alert from 'antd/es/alert';

/**
 * DIRECT_EXPENSE — Không tham chiếu Request/Advance nào.
 * Requirement §B.1: "Form giao diện sẽ ẩn ô chọn Mã".
 */
export function DirectExpenseFields() {
  return (
    <Alert
      type="info"
      showIcon
      message="Chi trực tiếp"
      description="Phiếu chi trực tiếp không tham chiếu Request hay Tạm ứng. Tiền được rút thẳng từ Hạn mức khả dụng của phòng ban."
    />
  );
}