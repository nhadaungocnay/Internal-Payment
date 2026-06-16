import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="permissionCode" string="Mã Quyền" />
  <field name="moduleName" string="Phân hệ (Module)" />
</tree>`;

export default function PermissionsAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_permissions" forceMode="list" customArch={arch} targetModel="Permission" />
      </div>
    </div>
  );
}

PermissionsAdmin.getLayout = (page: any) => page;
