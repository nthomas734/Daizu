'use client';
import { use } from 'react';
import { Confirmation } from '@/components/Confirmation';
export default function ConfirmPage({ params }: { params: Promise<{ id: string }> }) {
  return <Confirmation id={use(params).id} />;
}
