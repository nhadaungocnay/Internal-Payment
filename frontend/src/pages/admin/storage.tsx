import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="referenceType" string="Tham chiếu tới" />
  <field name="referenceId" string="ID Tham chiếu" />
  <field name="fileName" string="Tên File" />
  <field name="fileSize" string="Dung lượng" />
  <field name="mimeType" string="Định dạng" />
  <field name="storageUrl" string="Đường dẫn (URL)" />
  <field name="uploadedBy" string="Người tải lên" />
  <field name="createdAt" string="Ngày upload" />
</tree>`;

export default function StorageAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_storage" forceMode="list" customArch={arch} targetModel="Attachment" />
      </div>
    </div>
  );
}

StorageAdmin.getLayout = (page: any) => page;
