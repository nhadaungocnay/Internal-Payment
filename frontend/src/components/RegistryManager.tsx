import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';

type Condition = {
  code: string;
  name: string;
  evaluationScript: string;
  category?: 'Condition' | 'Validator' | 'Post-Function';
};

export const RegistryManager: React.FC = () => {
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [selectedCondition, setSelectedCondition] = useState<Condition | null>(null);
  
  // Test sandbox state
  const [testContext, setTestContext] = useState<string>('{\n  "amount": 50000000\n}');
  const [testResult, setTestResult] = useState<string>('');

  useEffect(() => {
    fetchConditions();
  }, []);

  const fetchConditions = async () => {
    try {
      const res = await fetch('http://localhost:3000/registry/conditions');
      const data = await res.json();
      setConditions(data);
    } catch (e) {
      console.error('Failed to fetch conditions', e);
    }
  };

  const handleCreateNew = () => {
    setSelectedCondition({
      code: 'NEW_RULE',
      name: 'Quy tắc mới',
      evaluationScript: 'result = context.amount <= 1000;',
      category: 'Condition'
    });
  };

  const handleSave = async () => {
    if (!selectedCondition) return;
    try {
      await fetch('http://localhost:3000/registry/conditions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedCondition)
      });
      alert('Đã lưu thành công!');
      fetchConditions();
    } catch (e) {
      alert('Lỗi khi lưu');
    }
  };

  const handleDelete = async (code: string) => {
    try {
      await fetch(`http://localhost:3000/registry/conditions/${code}`, {
        method: 'DELETE'
      });
      fetchConditions();
      if (selectedCondition?.code === code) setSelectedCondition(null);
    } catch (e) {
      alert('Lỗi khi xóa');
    }
  };

  const handleTestScript = async () => {
    if (!selectedCondition) return;
    try {
      const ctxObj = JSON.parse(testContext);
      const res = await fetch('http://localhost:3000/sandbox/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          script: selectedCondition.evaluationScript,
          context: ctxObj
        })
      });
      const data = await res.json();
      setTestResult(data.result ? '✅ TRUE (Hợp lệ)' : '❌ FALSE (Từ chối)');
    } catch (e: any) {
      setTestResult('⚠️ Lỗi: ' + e.message);
    }
  };

  const handleEditorDidMount = (editor: any, monaco: any) => {
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    });
    monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ES6,
      allowNonTsExtensions: true,
    });

    const libSource = `
      declare var result: any;
      interface CurrentUser { id: string; role: string; departmentId: string; }
      interface Budget { remaining: number; }
      interface Context {
        ticketId: string;
        amount: number;
        departmentId: string;
        currentUser: CurrentUser;
        budget: Budget;
        reason?: string;
      }
      declare var context: Context;
      
      /**
       * Thư viện SystemAPI (Được Sandbox Engine nhúng sẵn)
       * Dùng để gọi sang các Module khác hoặc gọi dịch vụ ngoài.
       */
      declare namespace SystemAPI {
        /** Gọi Module Core để lấy công nợ nhân viên */
        function getEmployeeDebt(empId: string): Promise<number>;
        /** Gửi Email thông báo */
        function sendEmail(to: string, subject: string, body: string): Promise<boolean>;
        /** Lấy tỷ giá ngoại tệ hiện tại */
        function getExchangeRate(currencyCode: string): Promise<number>;
        /** 
         * Đọc nội dung file tĩnh (Template/Config) từ thư mục an toàn trên Server
         */
        function readServerFile(filename: string): Promise<string>;
        /**
         * Gọi và thực thi một Script khác đang lưu trong Database (Tái sử dụng code).
         * @param ruleCode Mã của Rule cần gọi (VD: 'CALC_TAX')
         * @param customPayload Dữ liệu truyền sang cho Rule đó (Tùy chọn)
         */
        function callRule(ruleCode: string, customPayload?: any): Promise<any>;
      }
    `;
    monaco.languages.typescript.javascriptDefaults.addExtraLib(libSource, 'ts:filename/context.d.ts');
  };

  return (
    <div className="flex h-screen w-full bg-slate-50">
      {/* Sidebar Danh sách */}
      <div className="w-1/3 border-r p-4 bg-white overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-lg">Rule Registry</h2>
          <button onClick={handleCreateNew} className="text-sm bg-green-500 text-white px-2 py-1 rounded">+ Thêm mới</button>
        </div>
        <ul className="space-y-2">
          {conditions.map(cond => (
            <li 
              key={cond.code}
              className={`p-3 border rounded cursor-pointer flex justify-between items-center ${selectedCondition?.code === cond.code ? 'bg-blue-50 border-blue-200' : 'hover:bg-slate-100'}`}
              onClick={() => setSelectedCondition(cond)}
            >
              <div>
                <div className="font-semibold">{cond.code}</div>
                <div className="text-xs text-slate-500">{cond.name}</div>
                <div className="mt-1">
                  <span className="text-[10px] px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded font-medium">
                    {cond.category || 'Condition'}
                  </span>
                </div>
              </div>
              <button onClick={(e) => { e.stopPropagation(); handleDelete(cond.code); }} className="text-red-500 text-xs hover:underline">Xóa</button>
            </li>
          ))}
          {conditions.length === 0 && <p className="text-slate-400 text-sm">Chưa có quy tắc nào.</p>}
        </ul>
      </div>

      {/* Main Content Form */}
      <div className="w-2/3 p-6 overflow-y-auto">
        {selectedCondition ? (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-xl">Chỉnh sửa Rule: {selectedCondition.code}</h2>
              <button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded shadow">💾 Lưu Rule</button>
            </div>
            
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-1">Mã (Code)</label>
                <input type="text" className="w-full border rounded p-2" value={selectedCondition.code} onChange={e => setSelectedCondition({...selectedCondition, code: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tên mô tả</label>
                <input type="text" className="w-full border rounded p-2" value={selectedCondition.name} onChange={e => setSelectedCondition({...selectedCondition, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phân loại</label>
                <select className="w-full border rounded p-2 bg-white" value={selectedCondition.category || 'Condition'} onChange={e => setSelectedCondition({...selectedCondition, category: e.target.value as any})}>
                  <option value="Condition">Condition (Điều kiện)</option>
                  <option value="Validator">Validator (Kiểm chứng)</option>
                  <option value="Post-Function">Post-Function (Hành động)</option>
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Evaluation Script (JavaScript) <span className="text-xs text-slate-500 font-normal">Gán giá trị vào biến <code>result</code></span></label>
              <div className="h-64 border rounded overflow-hidden shadow-inner">
                <Editor 
                  defaultLanguage="javascript" 
                  theme="vs-dark"
                  value={selectedCondition.evaluationScript} 
                  onChange={(val) => setSelectedCondition({...selectedCondition, evaluationScript: val || ''})} 
                  onMount={handleEditorDidMount}
                  options={{ minimap: { enabled: false }, fontSize: 14 }}
                />
              </div>
            </div>

            {/* Sandbox Tester */}
            <div className="mt-8 p-4 bg-slate-100 border rounded shadow-sm">
              <h3 className="font-bold text-md mb-2 flex items-center">🧪 Sandbox Tester <span className="ml-2 text-xs font-normal text-slate-500">Chạy thử logic bằng Node.js Native vm</span></h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 text-slate-600">Giả lập Context Payload (JSON)</label>
                  <textarea 
                    className="w-full h-32 border rounded p-2 font-mono text-sm"
                    value={testContext}
                    onChange={e => setTestContext(e.target.value)}
                  />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-medium mb-1 text-slate-600">Kết quả Sandbox</label>
                  <div className="flex-1 bg-black text-white p-4 rounded font-mono text-lg flex items-center justify-center">
                    {testResult || 'Chưa có kết quả'}
                  </div>
                  <button onClick={handleTestScript} className="mt-2 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded">🚀 Chạy Test (Evaluate)</button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-slate-400">
            👈 Chọn một quy tắc ở cột trái hoặc tạo mới.
          </div>
        )}
      </div>
    </div>
  );
};
