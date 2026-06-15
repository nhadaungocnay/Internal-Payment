import React, { useState, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const WORKFLOW_ID = 'PAYMENT_WORKFLOW'; // Hardcode cho demo

export const VisualWorkflowBuilder: React.FC = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  
  const [statuses, setStatuses] = useState<any[]>([]);
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);

  const [registryConditions, setRegistryConditions] = useState<any[]>([]);
  const [registryValidators, setRegistryValidators] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // 1. Fetch available statuses
      const statusRes = await fetch('http://localhost:3000/workflow/statuses');
      const statusData = await statusRes.json();
      setStatuses(statusData);

      // 2. Fetch graph
      const graphRes = await fetch(`http://localhost:3000/workflow/${WORKFLOW_ID}/graph`);
      const graphData = await graphRes.json();
      
      const mappedNodes = graphData.nodes.map((n: any) => ({
        id: n.id,
        position: { x: n.positionX || 0, y: n.positionY || 0 },
        data: { label: n.status?.name || n.status?.code, statusCode: n.status?.code },
        style: { 
          background: 'rgba(30, 41, 59, 0.8)', 
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(148, 163, 184, 0.2)', 
          borderRadius: '12px', 
          padding: '16px',
          color: '#f8fafc',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          minWidth: '150px',
          textAlign: 'center' as const,
          fontWeight: '600',
          letterSpacing: '0.025em'
        }
      }));

      const mappedEdges = graphData.edges.map((e: any) => ({
        id: e.id,
        source: e.fromNode?.id,
        target: e.toNode?.id,
        label: e.actionName,
        animated: true,
        style: { stroke: '#60a5fa', strokeWidth: 2 },
        labelStyle: { fill: '#cbd5e1', fontWeight: 600, fontSize: 12 },
        labelBgStyle: { fill: 'rgba(15, 23, 42, 0.8)' },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#60a5fa' },
        data: { conditions: e.conditions || [], validators: e.validators || [] }
      }));

      setNodes(mappedNodes);
      setEdges(mappedEdges);

      // 3. Fetch registry
      const [condRes, valRes] = await Promise.all([
        fetch('http://localhost:3000/registry/conditions'),
        fetch('http://localhost:3000/registry/validators')
      ]);
      setRegistryConditions(await condRes.json());
      setRegistryValidators(await valRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge({ 
      ...params, 
      markerEnd: { type: MarkerType.ArrowClosed, color: '#60a5fa' },
      animated: true,
      style: { stroke: '#60a5fa', strokeWidth: 2 },
      data: { conditions: [], validators: [] }
    }, eds)),
    [setEdges],
  );

  const handleDragStart = (event: React.DragEvent, statusCode: string, statusName: string) => {
    event.dataTransfer.setData('application/reactflow', JSON.stringify({ statusCode, statusName }));
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const dataStr = event.dataTransfer.getData('application/reactflow');
    if (!dataStr) return;
    const { statusCode, statusName } = JSON.parse(dataStr);

    const position = {
      x: event.clientX - 250, // Trừ đi khoảng cách sidebar
      y: event.clientY - 40,
    };

    const newNode = {
      id: `node_${Date.now()}`,
      position,
      data: { label: statusName, statusCode },
      style: { 
        background: 'rgba(30, 41, 59, 0.8)', 
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(148, 163, 184, 0.2)', 
        borderRadius: '12px', 
        padding: '16px',
        color: '#f8fafc',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        minWidth: '150px',
        textAlign: 'center' as const,
        fontWeight: '600',
        letterSpacing: '0.025em'
      }
    };

    setNodes((nds) => nds.concat(newNode));
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  const handleSave = async () => {
    try {
      await fetch(`http://localhost:3000/workflow/${WORKFLOW_ID}/graph`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes, edges }),
      });
      alert('✅ Đã lưu sơ đồ thành công!');
    } catch (err) {
      alert('❌ Lỗi khi lưu sơ đồ');
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] w-full bg-[#0f172a] text-slate-200 overflow-hidden font-sans">
      {/* Sidebar: Danh sách Status */}
      <div className="w-72 bg-[#1e293b]/90 backdrop-blur-md border-r border-slate-700/50 p-6 z-10 flex flex-col shadow-2xl">
        <h2 className="font-bold text-xl mb-2 text-white tracking-wide">Kho Trạng Thái</h2>
        <p className="text-sm text-slate-400 mb-6 leading-relaxed">Kéo thả các trạng thái vào khung vẽ bên phải để xây dựng luồng.</p>
        
        <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
          {statuses.map(s => (
            <div
              key={s.code}
              className="group p-4 border border-slate-700/50 rounded-xl shadow-lg bg-gradient-to-br from-slate-800 to-slate-900 cursor-grab hover:border-blue-500/50 hover:shadow-blue-500/20 transition-all duration-300 transform hover:-translate-y-1"
              draggable
              onDragStart={(e) => handleDragStart(e, s.code, s.name)}
            >
              <div className="flex items-center space-x-3 mb-1">
                <div className="w-2 h-2 rounded-full bg-blue-500 group-hover:bg-blue-400 animate-pulse"></div>
                <div className="font-bold text-slate-200 tracking-wider text-sm">{s.code}</div>
              </div>
              <div className="text-xs text-slate-400 pl-5">{s.name}</div>
            </div>
          ))}
        </div>

        <button 
          onClick={handleSave} 
          className="mt-6 w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-3 rounded-xl font-bold shadow-lg shadow-blue-500/30 transition-all duration-300 transform hover:scale-[1.02] flex items-center justify-center space-x-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"></path></svg>
          <span>Lưu Đồ Thị</span>
        </button>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 h-full relative" onDrop={handleDrop} onDragOver={handleDragOver}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgeClick={(_, edge) => setSelectedEdge(edge)}
          onPaneClick={() => setSelectedEdge(null)}
          fitView
          colorMode="dark"
        >
          <Controls className="bg-slate-800 border-slate-700 fill-slate-300" />
          <MiniMap className="bg-slate-900 border-slate-700" maskColor="rgba(15, 23, 42, 0.7)" />
          <Background gap={16} size={1} color="#334155" />
        </ReactFlow>
      </div>

      {/* Transition Drawer (Bên phải) */}
      {selectedEdge && (
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[#1e293b]/95 backdrop-blur-xl border-l border-slate-700/50 p-6 flex flex-col z-20 shadow-2xl transition-transform duration-300 ease-out transform translate-x-0">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-bold text-xl text-white tracking-wide">Thuộc Tính Cạnh</h2>
            <button 
              onClick={() => setSelectedEdge(null)} 
              className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-full p-2 transition-colors duration-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>
          
          <div className="mb-6 space-y-2">
            <label className="block text-sm font-semibold text-slate-300">Tên Hành động (Label)</label>
            <input 
              type="text" 
              className="w-full bg-slate-900 border border-slate-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all duration-200" 
              value={selectedEdge.label as string || ''} 
              placeholder="Ví dụ: Phê duyệt, Từ chối..."
              onChange={(e) => {
                const newLabel = e.target.value;
                setEdges(eds => eds.map(ed => ed.id === selectedEdge.id ? { ...ed, label: newLabel } : ed));
                setSelectedEdge({ ...selectedEdge, label: newLabel });
              }}
            />
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-8">
            {/* Conditions Section */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <h3 className="font-bold text-sm text-emerald-400 tracking-wider uppercase">Điều Kiện (Conditions)</h3>
              </div>
              
              <div className="space-y-2 mb-3">
                {(selectedEdge.data?.conditions as string[] || []).map((code: string, idx: number) => (
                  <div key={idx} className="flex justify-between items-center bg-emerald-900/20 border border-emerald-500/30 p-3 rounded-lg text-sm text-emerald-100 group">
                    <span className="font-medium tracking-wide">{code}</span>
                    <button className="text-emerald-500/50 group-hover:text-emerald-400 transition-colors" onClick={() => {
                      const newConds = (selectedEdge.data?.conditions as string[]).filter(c => c !== code);
                      const newEdge = { ...selectedEdge, data: { ...selectedEdge.data, conditions: newConds } };
                      setEdges(eds => eds.map(ed => ed.id === selectedEdge.id ? newEdge : ed));
                      setSelectedEdge(newEdge);
                    }}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                ))}
                {(!selectedEdge.data?.conditions || (selectedEdge.data.conditions as string[]).length === 0) && (
                   <div className="text-slate-500 text-sm italic p-4 border border-dashed border-slate-700 rounded-lg text-center bg-slate-800/30">
                     Chưa có điều kiện ràng buộc nào.
                   </div>
                )}
              </div>
              <select className="w-full bg-slate-800 border border-slate-700 text-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm cursor-pointer transition-all hover:bg-slate-700/80" onChange={(e) => {
                if (!e.target.value) return;
                const newConds = [...(selectedEdge.data?.conditions as string[] || []), e.target.value];
                const newEdge = { ...selectedEdge, data: { ...selectedEdge.data, conditions: newConds } };
                setEdges(eds => eds.map(ed => ed.id === selectedEdge.id ? newEdge : ed));
                setSelectedEdge(newEdge);
                e.target.value = ""; // reset
              }}>
                <option value="">+ Thêm Condition từ Registry...</option>
                {registryConditions.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
              </select>
            </div>

            {/* Validators Section */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <svg className="w-5 h-5 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                <h3 className="font-bold text-sm text-rose-400 tracking-wider uppercase">Trình Xác Thực (Validators)</h3>
              </div>
              
              <div className="space-y-2 mb-3">
                {(selectedEdge.data?.validators as string[] || []).map((code: string, idx: number) => (
                  <div key={idx} className="flex justify-between items-center bg-rose-900/20 border border-rose-500/30 p-3 rounded-lg text-sm text-rose-100 group">
                    <span className="font-medium tracking-wide">{code}</span>
                    <button className="text-rose-500/50 group-hover:text-rose-400 transition-colors" onClick={() => {
                      const newVals = (selectedEdge.data?.validators as string[]).filter(c => c !== code);
                      const newEdge = { ...selectedEdge, data: { ...selectedEdge.data, validators: newVals } };
                      setEdges(eds => eds.map(ed => ed.id === selectedEdge.id ? newEdge : ed));
                      setSelectedEdge(newEdge);
                    }}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                ))}
                {(!selectedEdge.data?.validators || (selectedEdge.data.validators as string[]).length === 0) && (
                   <div className="text-slate-500 text-sm italic p-4 border border-dashed border-slate-700 rounded-lg text-center bg-slate-800/30">
                     Chưa có xác thực dữ liệu nào.
                   </div>
                )}
              </div>
              <select className="w-full bg-slate-800 border border-slate-700 text-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none text-sm cursor-pointer transition-all hover:bg-slate-700/80" onChange={(e) => {
                if (!e.target.value) return;
                const newVals = [...(selectedEdge.data?.validators as string[] || []), e.target.value];
                const newEdge = { ...selectedEdge, data: { ...selectedEdge.data, validators: newVals } };
                setEdges(eds => eds.map(ed => ed.id === selectedEdge.id ? newEdge : ed));
                setSelectedEdge(newEdge);
                e.target.value = ""; // reset
              }}>
                <option value="">+ Thêm Validator từ Registry...</option>
                {registryValidators.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
