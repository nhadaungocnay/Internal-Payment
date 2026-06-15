#!/bin/bash

echo "🚀 Bắt đầu cài đặt môi trường cho Hệ thống Thanh Toán Nội Bộ..."

# 1. Cài đặt Backend
echo "📦 Đang cài đặt thư viện cho Backend (NestJS)..."
cd backend
npm install --legacy-peer-deps
cd ..

# 2. Cài đặt Frontend
echo "📦 Đang cài đặt thư viện cho Frontend (Next.js)..."
cd frontend
npm install --legacy-peer-deps
cd ..

echo "✅ Cài đặt hoàn tất!"
echo ""
echo "Hướng dẫn khởi chạy (Dev Mode với SQLite):"
echo "  1. Mở Terminal mới, chạy Backend:  cd backend && npm run start:dev"
echo "  2. Mở Terminal mới, chạy Frontend: cd frontend && npm run dev"
echo ""
echo "Hướng dẫn khởi chạy (Production Mode với MSSQL):"
echo "  1. Dựng CSDL qua Docker: docker-compose up -d"
echo "  2. Mở Terminal mới, chạy Backend:  cd backend && NODE_ENV=production npm run start:dev"
echo "  3. Mở Terminal mới, chạy Frontend: cd frontend && npm run dev"
