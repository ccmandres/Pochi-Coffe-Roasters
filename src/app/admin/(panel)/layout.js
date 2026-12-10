import { Suspense } from 'react';
import Link from 'next/link';
import { BarChart3, BookOpen, Coffee, Gift, ExternalLink, LogOut, Settings } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { signOut } from '@/app/admin/actions';

export const metadata = {
  title: { default: 'Panel', template: '%s · Panel Pochi' },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: '/admin', label: 'Ventas', icon: BarChart3 },
  { href: '/admin/productos', label: 'Productos', icon: Coffee },
  { href: '/admin/promociones', label: 'Promociones', icon: Gift },
  { href: '/admin/recetas', label: 'Recetas', icon: BookOpen },
  { href: '/admin/configuracion', label: 'Configuración', icon: Settings },
];

async function AdminUser() {
  const { user } = await requireAdmin();
  return <p className="text-xs text-gray-400 truncate">{user.email}</p>;
}

export default function AdminLayout({ children }) {
  return (
    <div className="min-h-screen bg-pochi-cream font-sans lg:flex">
      <aside className="bg-pochi-blue text-white lg:w-64 lg:min-h-screen lg:sticky lg:top-0 flex lg:flex-col">
        <div className="px-6 py-5 lg:py-8 hidden sm:block">
          <Link href="/admin" className="flex flex-col">
            <span className="text-2xl font-serif font-bold leading-none">Pochi</span>
            <span className="text-[9px] tracking-widest text-pochi-orange uppercase font-semibold mt-1">Panel encargado</span>
          </Link>
        </div>
        <nav className="flex lg:flex-col flex-1 px-3 gap-1 overflow-x-auto items-center lg:items-stretch">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
            >
              <item.icon className="w-4 h-4 text-pochi-orange" />
              {item.label}
            </Link>
          ))}
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-white/10 hover:text-white whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            Ver tienda
          </Link>
        </nav>
        <div className="px-4 lg:px-6 py-4 lg:py-6 border-white/10 lg:border-t space-y-2 shrink-0">
          <div className="hidden lg:block">
            <Suspense fallback={<p className="text-xs text-gray-400">…</p>}>
              <AdminUser />
            </Suspense>
          </div>
          <form action={signOut}>
            <button className="flex items-center gap-2 text-sm text-gray-300 hover:text-white">
              <LogOut className="w-4 h-4" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-8 lg:py-10">
        <Suspense fallback={<div className="h-96 rounded-2xl bg-white/60 animate-pulse" />}>{children}</Suspense>
      </main>
    </div>
  );
}
