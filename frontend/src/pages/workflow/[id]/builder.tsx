import React, { useState, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ReactFlow, Controls, Background, applyNodeChanges, applyEdgeChanges, addEdge, Node, Edge, Connection } from 'reactflow';
import 'reactflow/dist/style.css';

const initialNodes: Node[] = [
  { id: '1', position: { x: 50, y: 150 }, data: { label: 'Draft' }, type: 'input' },
  { id: '2', position: { x: 250, y: 150 }, data: { label: 'Pending Manager' } },
  { id: '3', position: { x: 500, y: 150 }, data: { label: 'Pending CFO' } },
  { id: '4', position: { x: 750, y: 150 }, data: { label: 'Approved' }, type: 'output' },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', label: 'Submit', animated: true },
  { id: 'e2-3', source: '2', target: '3', label: 'Approve' },
  { id: 'e3-4', source: '3', target: '4', label: 'Approve' },
];

export default function WorkflowBuilder() {
  const router = useRouter();
  const { id } = router.query;

  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);

  const onNodesChange = useCallback(
    (changes: any) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes: any) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge(params, eds)),
    []
  );

  const onEdgeClick = (event: React.MouseEvent, edge: Edge) => {
    setSelectedEdge(edge);
  };

  const onPaneClick = () => {
    setSelectedEdge(null);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Head>
        <title>Workflow Builder | {id}</title>
      </Head>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col h-full">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/admin/workflows')} className="text-gray-500 hover:text-gray-900">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <h2 className="text-xl font-bold text-gray-900">Workflow Builder: {id}</h2>
          </div>
          <button className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium shadow hover:bg-primary/90 transition-colors">
            Save Workflow
          </button>
        </header>

        <div className="flex-1 relative">
          <ReactFlow 
            nodes={nodes} 
            edges={edges} 
            onNodesChange={onNodesChange} 
            onEdgesChange={onEdgesChange} 
            onConnect={onConnect}
            onEdgeClick={onEdgeClick}
            onPaneClick={onPaneClick}
            fitView
          >
            <Background color="#ccc" gap={16} />
            <Controls />
          </ReactFlow>
        </div>
      </div>

      {/* Properties Panel (Sidebar Right) */}
      <div className={`w-80 bg-white border-l border-gray-200 shadow-xl flex flex-col transition-transform duration-300 ${selectedEdge ? 'translate-x-0' : 'translate-x-full absolute right-0 h-full'}`}>
        {selectedEdge ? (
          <>
            <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
              <h3 className="font-bold text-gray-900">Transition Rules</h3>
              <button onClick={() => setSelectedEdge(null)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-4 flex-1 overflow-y-auto space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Action Name (Label)</label>
                <input 
                  type="text" 
                  value={selectedEdge.label as string || ''}
                  onChange={(e) => setEdges(eds => eds.map(ed => ed.id === selectedEdge.id ? { ...ed, label: e.target.value } : ed))}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent"
                />
              </div>

              {/* Conditions */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-semibold text-gray-800 text-sm">Conditions (Điều kiện)</h4>
                  <button className="text-primary text-xs font-medium hover:underline">+ Add</button>
                </div>
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm">
                  <span className="font-bold text-blue-800">Must be:</span> <span className="text-blue-600">Requester's Manager</span>
                </div>
              </div>

              {/* Validators */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-semibold text-gray-800 text-sm">Validators (Chặn lỗi)</h4>
                  <button className="text-primary text-xs font-medium hover:underline">+ Add</button>
                </div>
                <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-sm">
                  <span className="font-bold text-red-800">Check:</span> <span className="text-red-600">Budget Limit Available</span>
                </div>
              </div>

              {/* Post Functions */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-semibold text-gray-800 text-sm">Post-Functions (Hành động)</h4>
                  <button className="text-primary text-xs font-medium hover:underline">+ Add</button>
                </div>
                <div className="p-3 bg-green-50 border border-green-100 rounded-lg text-sm space-y-2">
                  <div><span className="font-bold text-green-800">Do:</span> <span className="text-green-600">Update Status</span></div>
                  <div><span className="font-bold text-green-800">Do:</span> <span className="text-green-600">Send Email Notification</span></div>
                </div>
              </div>

            </div>
          </>
        ) : (
          <div className="p-6 text-center text-gray-500 mt-20">
            <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
            <p>Click on an Edge (Mũi tên nối) on the Canvas to configure Transition Rules.</p>
          </div>
        )}
      </div>
    </div>
  );
}

WorkflowBuilder.getLayout = (page: any) => page;
