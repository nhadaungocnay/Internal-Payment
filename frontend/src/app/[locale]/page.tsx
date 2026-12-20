"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/axios';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // ttnb#479: session lives in httpOnly cookies; probe /auth/me.
    apiClient
      .get('/auth/me')
      .then(() => router.replace('/workspace/requester'))
      .catch(() => router.replace('/login'));
  }, [router]);

  return null; // Return null to prevent flashing content
}
