import React from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import Link from 'next/link';

export default function SystemDashboard() {
  return (
    <AdminLayout title="System Overview" role="system">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 text-sm font-medium mb-1">Active Workflows</h3>
          <p className="text-3xl font-bold text-gray-900">4</p>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-500 font-medium">Healthy</span>
            <span className="text-gray-400 ml-2">All running smooth</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 text-sm font-medium mb-1">Script Sandbox Errors</h3>
          <p className="text-3xl font-bold text-gray-900">0</p>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-gray-500 font-medium">Last 24 hours</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 text-sm font-medium mb-1">Pending Sync</h3>
          <p className="text-3xl font-bold text-orange-600">12</p>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-gray-500 font-medium">Transactions to ERP</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-gray-900">Quick Actions</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/admin/workflows" className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-primary transition-colors flex items-center gap-4">
            <div className="w-12 h-12 bg-primary/10 text-primary rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Edit Workflows</h3>
              <p className="text-sm text-gray-500">Modify visual status transitions</p>
            </div>
          </Link>
          <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-100 text-gray-600 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Script Registry</h3>
              <p className="text-sm text-gray-500">Manage JS code for Sandbox</p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

SystemDashboard.getLayout = (page: any) => page;
