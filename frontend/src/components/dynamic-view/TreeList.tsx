import React, { useState, useEffect } from 'react';

export default function TreeList({ arch, onRowClick, targetModel }: { arch?: string, onRowClick?: (row: any) => void, targetModel?: string }) {
  const [columns, setColumns] = useState<{name: string, string: string}[]>([]);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (arch) {
      // Basic XML parser to extract <field name="..." string="..." />
      const fieldRegex = /<field\s+name="([^"]+)"\s+string="([^"]+)"\s*\/>/g;
      const extractedCols = [];
      let match;
      while ((match = fieldRegex.exec(arch)) !== null) {
        extractedCols.push({ name: match[1], string: match[2] });
      }
      setColumns(extractedCols);
    }
  }, [arch]);

  // Fetch Data
  useEffect(() => {
    if (targetModel) {
      setLoading(true);
      fetch(`http://localhost:3000/api/data/${targetModel}`)
        .then(res => res.json())
        .then(resData => {
          setData(Array.isArray(resData) ? resData : []);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching data:', err);
          setData([]);
          setLoading(false);
        });
    } else {
      setData([]);
    }
  }, [targetModel]);

  if (!arch) return <div className="text-gray-500 p-4">No Tree Architecture found</div>;

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="w-12 px-4 py-3 text-center">
              <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
            </th>
            {columns.map((col, idx) => (
              <th key={idx} className="px-4 py-3 font-semibold text-gray-700">
                {col.string}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {loading ? (
            <tr><td colSpan={columns.length + 1} className="p-4 text-center text-gray-500">Đang tải dữ liệu...</td></tr>
          ) : data.length === 0 ? (
            <tr><td colSpan={columns.length + 1} className="p-4 text-center text-gray-500">Không có dữ liệu</td></tr>
          ) : data.map((row, rIdx) => (
            <tr 
              key={rIdx} 
              className="hover:bg-gray-50 cursor-pointer"
              onClick={() => onRowClick && onRowClick(row)}
            >
              <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              </td>
              {columns.map((col, cIdx) => (
                <td key={cIdx} className="px-4 py-3 text-gray-900">
                  {col.name === 'status' ? (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      row[col.name] === 'Approved' ? 'bg-green-100 text-green-800' : 
                      row[col.name] === 'Pending Approval' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {row[col.name as keyof typeof row]}
                    </span>
                  ) : col.name === 'id' ? (
                    <span className="font-bold text-blue-600">{row[col.name as keyof typeof row]}</span>
                  ) : (
                    row[col.name as keyof typeof row]
                  )}
                </td>
              ))}
            </tr>
          ))}
          {/* Empty rows to fill space */}
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length + 1} className="px-4 py-8 text-center text-gray-500">
                Không có dữ liệu
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
