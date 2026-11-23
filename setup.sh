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
echo "Hướng dẫn khởi chạy (Production Mode với Docker Compose & PostgreSQL):"
echo "  1. Tạo .env (DB_PASSWORD, JWT_SECRET, CORS_ORIGIN) và chạy: docker compose up -d --build"
echo "  2. Hoặc chạy thủ công Backend:  cd backend && npm run build && DB_SYNCHRONIZE=false NODE_ENV=production npm run start:prod"
echo "  3. Hoặc chạy thủ công Frontend: cd frontend && npm run build && NODE_ENV=production npm run start"
