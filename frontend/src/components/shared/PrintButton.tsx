'use client';

import React from 'react';
import { Button } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';

/**
 * Print the current document detail (ttnb#391 / V2-14).
 * The nearest ancestor with class "print-area" is printed; see globals.css.
 */
export default function PrintButton() {
  return (
    <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
      In chứng từ
    </Button>
  );
}
