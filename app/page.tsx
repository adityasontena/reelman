'use client';

import dynamic from 'next/dynamic';

const Studio = dynamic(() => import('@/App').then((mod) => mod.App), {
  ssr: false,
});

export default function Page() {
  return <Studio />;
}
