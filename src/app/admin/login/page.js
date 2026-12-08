import { Suspense } from 'react';
import Link from 'next/link';
import LoginForm from './LoginForm';

export const metadata = { title: 'Ingreso encargado', robots: { index: false } };

export default function LoginPage({ searchParams }) {
  return (
    <main className="min-h-screen bg-pochi-blue flex items-center justify-center px-4 font-sans">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-8 space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex flex-col">
            <span className="text-3xl font-serif font-bold text-pochi-blue leading-none">Pochi</span>
            <span className="text-[9px] tracking-widest text-pochi-gray uppercase font-semibold mt-1">Coffee Roasters</span>
          </Link>
          <h1 className="mt-4 text-lg font-semibold text-pochi-dark">Panel del encargado</h1>
        </div>
        <Suspense>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
