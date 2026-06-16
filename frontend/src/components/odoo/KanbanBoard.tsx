import React, { useState } from 'react';

// Mock Kanban Data mapped to columns
const MOCK_COLUMNS = [
  { id: 'col1', title: 'New', status: 'Draft' },
  { id: 'col2', title: 'In Progress', status: 'Pending Approval' },
  { id: 'col3', title: 'Done', status: 'Approved' },
];

const MOCK_CARDS = [
  { id: 'c1', title: 'Mua 10 Laptop Dell', amount: '250,000,000', status: 'Draft' },
  { id: 'c2', title: 'Tạm ứng công tác phí', amount: '5,000,000', status: 'Pending Approval' },
  { id: 'c3', title: 'Thanh toán tiền điện', amount: '12,000,000', status: 'Approved' },
];

export default function KanbanBoard({ arch }: { arch?: string }) {
  const [cards, setCards] = useState(MOCK_CARDS);

  const handleDragStart = (e: React.DragEvent, cardId: string) => {
    e.dataTransfer.setData('cardId', cardId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    const cardId = e.dataTransfer.getData('cardId');
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, status: targetStatus } : c));
  };

  return (
    <div className="flex gap-6 h-full overflow-x-auto pb-4">
      {MOCK_COLUMNS.map(col => (
        <div 
          key={col.id} 
          className="flex-shrink-0 w-80 bg-gray-100 rounded-lg flex flex-col max-h-full"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, col.status)}
        >
          <div className="p-3 font-bold text-gray-700 border-b border-gray-200">
            {col.title} <span className="text-sm font-normal text-gray-500 ml-2">({cards.filter(c => c.status === col.status).length})</span>
          </div>
          
          <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-3 min-h-[200px]">
            {cards.filter(c => c.status === col.status).map(card => (
              <div 
                key={card.id}
                draggable
                onDragStart={(e) => handleDragStart(e, card.id)}
                className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 cursor-grab active:cursor-grabbing hover:border-blue-400 transition-colors"
              >
                <div className="font-medium text-gray-900 mb-2">{card.title}</div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">{card.id}</span>
                  <span className="font-bold text-green-600">{card.amount} đ</span>
                </div>
              </div>
            ))}
            
            {/* Empty state to allow dropping */}
            {cards.filter(c => c.status === col.status).length === 0 && (
              <div className="h-full border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 text-sm">
                Drop cards here
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
