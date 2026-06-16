import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

export default function WorkspaceDashboard() {
  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Workspace</h1>
        <p className="text-gray-500 mt-1">Quản lý và theo dõi các công việc được giao</p>
      </div>

      {/* Grid Layout for Dynamic Widgets */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Widget 1: My Pending Approvals */}
        <div className="col-span-1 xl:col-span-2">
          <DynamicViewEngine actionId="action_workspace_my_approvals" />
        </div>

        {/* Widget 2: My Created Requests */}
        <div className="col-span-1">
          <DynamicViewEngine actionId="action_workspace_my_requests" />
        </div>

        {/* Widget 3: Quick Stats (Mocked for now) */}
        <div className="col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 min-h-[300px]">
            <h3 className="font-bold text-gray-800 mb-4">Thống kê nhanh</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-sm text-blue-600 font-medium">Chờ duyệt</div>
                <div className="text-2xl font-bold text-blue-900 mt-1">12</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-sm text-green-600 font-medium">Đã giải ngân</div>
                <div className="text-2xl font-bold text-green-900 mt-1">45</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

WorkspaceDashboard.getLayout = (page: any) => page;
