import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="roleCode" string="Mã Role" />
  <field name="roleName" string="Tên Role" />
  <field name="description" string="Mô tả" />
  <field name="permissions" string="Danh sách Quyền" />
</tree>`;

export default function RolesAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_roles" forceMode="list" customArch={arch} targetModel="Role" />
      </div>
    </div>
  );
}

RolesAdmin.getLayout = (page: any) => page;
