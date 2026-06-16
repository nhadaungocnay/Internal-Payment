import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="userId" string="Người thực hiện" />
  <field name="actionType" string="Hành động" />
  <field name="tableName" string="Bảng dữ liệu" />
  <field name="recordId" string="ID Bản ghi" />
  <field name="oldValues" string="Dữ liệu cũ" />
  <field name="newValues" string="Dữ liệu mới" />
  <field name="ipAddress" string="IP" />
  <field name="timestamp" string="Thời gian" />
</tree>`;

export default function AuditAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_audit" forceMode="list" customArch={arch} targetModel="AuditLog" />
      </div>
    </div>
  );
}

AuditAdmin.getLayout = (page: any) => page;
