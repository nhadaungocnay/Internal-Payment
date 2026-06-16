import React, { useState, useEffect } from 'react';

interface FormBuilderProps {
  arch?: string; // We reuse the tree XML to extract fields for the form
  initialData?: any; // If null, it's Create mode. If object, it's Edit mode.
  onSave: (data: any) => void;
  onCancel: () => void;
  onDelete?: (id: string) => void;
  targetModel?: string;
}

export default function FormBuilder({ arch, initialData, onSave, onCancel, onDelete, targetModel }: FormBuilderProps) {
  const [fields, setFields] = useState<any[]>([]);
  const [formData, setFormData] = useState<any>({});

  // Parse XML to get fields
  useEffect(() => {
    if (arch) {
      const fieldRegex = /<field\s+([^>]+)\s*\/>/g;
      const attrRegex = /(\w+)="([^"]*)"/g;
      const extractedFields = [];
      
      let match;
      while ((match = fieldRegex.exec(arch)) !== null) {
        const attrsStr = match[1];
        const fieldData: any = {};
        
        let attrMatch;
        while ((attrMatch = attrRegex.exec(attrsStr)) !== null) {
          fieldData[attrMatch[1]] = attrMatch[2];
        }
        
        if (fieldData.name && fieldData.string) {
          extractedFields.push(fieldData);
        }
      }
      setFields(extractedFields);
    }
  }, [arch]);

  // Set initial data
  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({});
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetModel) {
      alert('Không xác định được Model đích để lưu!');
      return;
    }
    
    try {
      // Very basic logic: if there is initialData, we PUT, else we POST
      // In a real app we'd use a generic ID field
      const primaryKey = formData.id || formData.configKey || formData.email || formData.roleCode || formData.actionName || formData.viewName;
      const isUpdate = !!initialData && !!primaryKey;
      const url = "http://localhost:3000/api/data/" + targetModel + (isUpdate ? '/' + primaryKey : '');
      const method = isUpdate ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!res.ok) {
        throw new Error('Lỗi từ Server');
      }

      const savedData = await res.json();
      onSave(savedData);
    } catch (err) {
      console.error(err);
      alert('Lưu dữ liệu thất bại. Hãy kiểm tra lại console log!');
    }
  };

  if (!arch) return <div className="text-gray-500 p-4">No Architecture found to build form</div>;

  const isEditMode = !!initialData;

  return (
    <div className="bg-white rounded-lg p-6 border border-gray-200 shadow-sm max-w-4xl mx-auto">
      <div className="mb-6 border-b border-gray-200 pb-4 flex justify-between items-center">
        <h3 className="text-xl font-bold text-gray-800">
          {isEditMode ? 'Sửa Bản Ghi' : 'Tạo Mới Bản Ghi'}
        </h3>
        <div className="flex gap-2">
          {isEditMode && onDelete && (
            <button 
              type="button"
              onClick={() => {
                if (window.confirm('Bạn có chắc chắn muốn xóa bản ghi này?')) {
                  onDelete(formData.id || formData.configKey || formData.email);
                }
              }}
              className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {fields.map((field) => (
            <div key={field.name} className="flex flex-col">
              <label className="text-sm font-semibold text-gray-700 mb-1">
                {field.string}
              </label>
              {field.type === 'select' ? (
                <select
                  name={field.name}
                  value={formData[field.name] || ''}
                  onChange={handleChange}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow bg-white"
                >
                  <option value="">-- Chọn {field.string.toLowerCase()} --</option>
                  {(field.options || '').split(',').map((opt: string) => {
                    const [val, label] = opt.includes(':') ? opt.split(':') : [opt, opt];
                    return <option key={val} value={val}>{label}</option>;
                  })}
                </select>
              ) : ['architectureXML', 'oldValues', 'newValues', 'domainFilter'].includes(field.name) ? (
                <textarea
                  name={field.name}
                  value={formData[field.name] || ''}
                  onChange={(e: any) => handleChange(e)}
                  rows={5}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow font-mono text-sm"
                  placeholder={"Nhập " + field.string.toLowerCase() + "..."}
                />
              ) : (
                <input
                  type="text"
                  name={field.name}
                  value={formData[field.name] || ''}
                  onChange={handleChange}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
                  placeholder={"Nhập " + field.string.toLowerCase() + "..."}
                />
              )}
            </div>
          ))}
        </div>

        {/* Form Actions */}
        <div className="pt-6 border-t border-gray-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Hủy Bỏ
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            {isEditMode ? 'Lưu Thay Đổi' : 'Tạo Mới'}
          </button>
        </div>
      </form>
    </div>
  );
}
