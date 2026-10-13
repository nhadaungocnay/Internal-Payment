'use client';

import { useState } from 'react';
import { Form } from 'antd';
import { message } from '@/lib/feedback';

interface UseWorkflowRuleHandlersProps {
  selectedTags: string[];
  setSelectedTags: React.Dispatch<React.SetStateAction<string[]>>;
  elementType: 'node' | 'edge' | null;
  selectedElement: any;
  setSelectedElement: (el: any) => void;
  updateEdgeData: (edgeId: string, key: string, value: any) => void;
}

export function useWorkflowRuleHandlers({
  elementType,
  selectedElement,
  setSelectedElement,
  updateEdgeData,
  selectedTags,
  setSelectedTags,
}: UseWorkflowRuleHandlersProps) {
  const [isAddRuleModalOpen, setIsAddRuleModalOpen] = useState(false);
  const [addRuleTarget, setAddRuleTarget] = useState<((script: any) => void) | null>(null);
  const [selectedRuleCategory, setSelectedRuleCategory] = useState('All rules');
  const [selectedDomainCategory, setSelectedDomainCategory] = useState('All categories');
  const [searchRuleText, setSearchRuleText] = useState('');

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'BUDGET': return 'green';
      case 'APPROVAL': return 'blue';
      case 'PAYMENT': return 'purple';
      case 'SYSTEM': return 'geekblue';
      default: return 'default';
    }
  };

  const [isHealthCheckModalOpen, setIsHealthCheckModalOpen] = useState(false);


  const [isEditRuleModalOpen, setIsEditRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<{ script: any, onSave: (updatedScript: any) => void } | null>(null);
  const [editRuleForm] = Form.useForm();

  const handleSaveRuleEdit = () => {
    editRuleForm.validateFields().then(values => {
      let updatedScriptParams = {};
      if (editingRule?.script?.ScriptCode === 'ASSIGN_TO_FIELD') {
        updatedScriptParams = { sourceEntity: values.sourceEntity, fieldName: values.fieldName };
      } else if (editingRule?.script?.ScriptCode === 'APPROVAL_TRANSITION') {
        updatedScriptParams = { ApprovalTreeTypeCode: values.ApprovalTreeTypeCode };
      } else if (editingRule?.script?.ScriptCode === 'NOTIFICATION_EVENT' || editingRule?.script?.ScriptCode === 'FIRE_EVENT') {
        updatedScriptParams = { EventCode: values.EventCode };
      } else {
        try {
          updatedScriptParams = JSON.parse(values.rawJson);
        } catch (e) {
          alert("JSON không hợp lệ");
          return;
        }
      }
      
      const updatedScript = { ...editingRule?.script, Params: updatedScriptParams };
      if (editingRule?.onSave) {
        editingRule.onSave(updatedScript);
      }

      setIsEditRuleModalOpen(false);
    });
  };

  const RULE_CATEGORIES = [
    { type: 'CONDITION', label: 'Conditions' },
    { type: 'VALIDATOR', label: 'Validators' },
    { type: 'POST_FUNCTION', label: 'Post-functions' }
  ];

  const handleAddRule = (script: any) => {
    if (elementType === 'edge' && selectedElement) {
      let scriptToAdd = { ...script };
      if (scriptToAdd.ScriptCode === 'APPROVAL_TRANSITION') {
        const typeCode = window.prompt("Nhập loại cây phê duyệt (DEPARTMENT hoặc ACCOUNTING_COST):", "DEPARTMENT");
        if (typeCode) {
          scriptToAdd.Params = { ApprovalTreeTypeCode: typeCode };
        } else {
          return; // cancelled
        }
      } else if (scriptToAdd.ScriptCode === 'ASSIGN_TO_FIELD') {
        const sourceEntity = window.prompt("Nhập đối tượng chứa chức danh (Request, Advance, Payment, Budget):", "Advance");
        if (!sourceEntity) return;
        const fieldName = window.prompt("Nhập tên trường chứa ID người xử lý (VD: AccountantID, DefaultBudgetManagerID, BuyerID):", "AccountantID");
        if (!fieldName) return;
        scriptToAdd.Params = { sourceEntity, fieldName };
      }

      if (addRuleTarget) {
        if (scriptToAdd.ScriptType !== 'CONDITION') {
          message.error('Bạn chỉ có thể thêm điều kiện (CONDITION) vào nhóm này.');
          return;
        }
        addRuleTarget(scriptToAdd);
        setIsAddRuleModalOpen(false);
        setAddRuleTarget(null);
        return;
      }

      const edgeData = selectedElement.data || {};
      const key = scriptToAdd.ScriptType === 'CONDITION' ? 'conditions' 
        : scriptToAdd.ScriptType === 'VALIDATOR' ? 'validators' 
        : 'postFunctions';
      
      let updatedValue: any;
      if (key === 'conditions') {
        let currentValue = edgeData.conditions;
        if (!currentValue) currentValue = { operator: 'AND', rules: [] };
        else if (Array.isArray(currentValue)) currentValue = { operator: 'AND', rules: currentValue };
        
        updatedValue = { ...currentValue, rules: [...currentValue.rules, scriptToAdd] };
      } else {
        const currentArray = edgeData[key] || [];
        updatedValue = [...currentArray, scriptToAdd];
      }
      
      updateEdgeData(selectedElement.id, 'data', {
        ...edgeData,
        [key]: updatedValue
      });
      
      setSelectedElement({
        ...selectedElement,
        data: {
          ...edgeData,
          [key]: updatedValue
        }
      });
      
      setIsAddRuleModalOpen(false);
    }
  };

  const handleDeleteRule = (key: 'conditions' | 'validators' | 'postFunctions', idx: number) => {
    if (elementType === 'edge' && selectedElement) {
      const edgeData = selectedElement.data || {};
      
      let updatedValue: any;
      if (key === 'conditions') {
        let currentValue = edgeData.conditions;
        if (Array.isArray(currentValue)) currentValue = { operator: 'AND', rules: currentValue };
        const updatedRules = (currentValue?.rules || []).filter((_: any, i: number) => i !== idx);
        updatedValue = { ...currentValue, rules: updatedRules };
      } else {
        const currentArray = edgeData[key] || [];
        updatedValue = currentArray.filter((_: any, i: number) => i !== idx);
      }
      
      updateEdgeData(selectedElement.id, 'data', {
        ...edgeData,
        [key]: updatedValue
      });

      setSelectedElement({
        ...selectedElement,
        data: {
          ...edgeData,
          [key]: updatedValue
        }
      });
    }
  };

  return {
    isAddRuleModalOpen,
    setIsAddRuleModalOpen,
    addRuleTarget,
    setAddRuleTarget,
    selectedRuleCategory,
    setSelectedRuleCategory,
    selectedDomainCategory,
    setSelectedDomainCategory,
    selectedTags,
    setSelectedTags,
    searchRuleText,
    setSearchRuleText,
    getCategoryColor,
    isHealthCheckModalOpen,
    setIsHealthCheckModalOpen,
    isEditRuleModalOpen,
    setIsEditRuleModalOpen,
    editingRule,
    setEditingRule,
    editRuleForm,
    handleSaveRuleEdit,
    RULE_CATEGORIES,
    handleAddRule,
    handleDeleteRule,
  };
}