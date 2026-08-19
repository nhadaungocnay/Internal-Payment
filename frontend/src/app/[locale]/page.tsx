"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      router.replace('/login');
    } else {
      router.replace('/workspace/requester'); // Redirect to workspace default
    }
  }, [router]);

  return null; // Return null to prevent flashing content
}
