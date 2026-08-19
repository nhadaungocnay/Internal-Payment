const arr = [{ id: 'E0000000-0000-0000-0000-000000000001', name: 'IT' }];
const normalizeId = (id: any) => String(id || '').toLowerCase().trim();
const map = Object.fromEntries(arr.map((e) => [normalizeId(e.id), e.name]));
console.log(map[normalizeId('e0000000-0000-0000-0000-000000000001')] || 'fallback');
