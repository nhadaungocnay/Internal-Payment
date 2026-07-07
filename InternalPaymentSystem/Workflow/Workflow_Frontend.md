# WORKFLOW - THIẾT KẾ FRONTEND CHI TIẾT (Next.js)

---

## 1. CẤU TRÚC THƯ MỤC
```
src/app/(dashboard)/workflow/
  ├── page.tsx                        ← Danh sách Workflows
  ├── [id]/designer/page.tsx          ← Flowchart Designer
  ├── scripts/page.tsx                ← Script Registry + Monaco Editor
  ├── properties/page.tsx             ← Property Dictionary Manager

src/app/(dashboard)/approval/
  ├── inbox/page.tsx                  ← Kanban/List việc cần duyệt
  ├── trees/page.tsx                  ← Cây phê duyệt Builder
  └── delegations/page.tsx            ← Calendar ủy quyền

src/components/workflow/
  ├── WorkflowDesigner.tsx            ← ReactFlow canvas
  ├── PropertiesPanel.tsx             ← Panel cấu hình Node/Edge
  ├── QueryBuilder.tsx                ← AND/OR condition builder
  ├── ScriptEditor.tsx                ← Monaco Editor wrapper
  ├── TransitionButtons.tsx           ← Render nút chuyển trạng thái
  ├── ApprovalTimeline.tsx            ← Thanh tracking dọc
  ├── ApprovalInbox.tsx               ← Kanban/DataGrid inbox
  └── modals/
      ├── RejectModal.tsx             ← Form nhập lý do từ chối
      ├── TaxModal.tsx                ← Form nhập thuế
      └── CommentModal.tsx            ← Form ghi chú
```

---

## 2. COMPONENT CHI TIẾT

### 2.1. WorkflowDesigner (ReactFlow)
```tsx
import ReactFlow, { Controls, Background } from 'reactflow';

export function WorkflowDesigner({ workflowId }: Props) {
  const { data } = useWorkflowDiagram(workflowId);
  const [nodes, setNodes, onNodesChange] = useNodesState(data?.nodes || []);
  const [edges, setEdges, onEdgesChange] = useEdgesState(data?.edges || []);
  const [selectedElement, setSelectedElement] = useState(null);

  const onConnect = (connection) => {
    // Tạo Transition mới qua API
    workflowApi.createTransition(workflowId, {
      fromStatusId: connection.source,
      toStatusId: connection.target,
    });
  };

  return (
    <div className="designer-layout">
      <div className="canvas">
        <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange} onConnect={onConnect}
          onNodeClick={(_, node) => setSelectedElement(node)}
          onEdgeClick={(_, edge) => setSelectedElement(edge)}>
          <Controls />
          <Background />
        </ReactFlow>
      </div>
      <div className="properties-panel">
        {selectedElement && <PropertiesPanel element={selectedElement} />}
      </div>
    </div>
  );
}
```

### 2.2. TransitionButtons (Render nút chuyển trạng thái)
```tsx
// Component này nằm trên form chứng từ (Request, Payment...)
export function TransitionButtons({ transactionId }: Props) {
  const { data: transitions } = useAvailableTransitions(transactionId);
  const executeMutation = useExecuteTransition();

  const handleClick = async (transition) => {
    // Nếu có ScreenCode → Mở Modal tương ứng trước
    if (transition.ScreenCode) {
      const ModalComponent = SCREEN_MAP[transition.ScreenCode]; // { REJECT_SCREEN: RejectModal }
      const payload = await openModal(ModalComponent);
      if (!payload) return; // User bấm Cancel
      await executeMutation.mutateAsync({ transactionId, transitionId: transition.id, payload });
    } else {
      await executeMutation.mutateAsync({ transactionId, transitionId: transition.id, payload: {} });
    }
  };

  return (
    <div className="transition-buttons">
      {transitions?.map(t => (
        <Button key={t.id} variant={t.isApprove ? 'success' : 'danger'} onClick={() => handleClick(t)}>
          {t.TransitionName}
        </Button>
      ))}
    </div>
  );
}
```

### 2.3. SCREEN_MAP (Map ScreenCode → Modal Component)
```tsx
// screen-map.ts
import { RejectModal } from './modals/RejectModal';
import { TaxModal } from './modals/TaxModal';
import { CommentModal } from './modals/CommentModal';

export const SCREEN_MAP: Record<string, React.ComponentType> = {
  'REJECT_SCREEN': RejectModal,
  'TAX_SCREEN': TaxModal,
  'COMMENT_SCREEN': CommentModal,
};
```

---

## 3. RỦI RO FRONTEND
1. 🔴 **ReactFlow bundle size:** ~200KB. Chỉ load trên trang Designer (Dynamic import `next/dynamic`).
2. 🔴 **Monaco Editor bundle size:** ~2MB. Chỉ load trên trang Script Registry (Dynamic import).
3. ⚠️ **ScreenCode không tìm thấy Modal:** Nếu Admin cấu hình ScreenCode mà Dev chưa code Modal → Fallback hiện CommentModal mặc định.
4. ⚠️ **Optimistic Update Inbox:** Sau khi duyệt, phiếu biến mất khỏi Inbox nhưng API chưa commit → Invalidate query cache sau mutation.
