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
      router.replace('/org/department'); // Or dashboard if you have one
    }
  }, [router]);

  return null; // Return null to prevent flashing content
}
