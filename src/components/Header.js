'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, User, ShoppingBag, Menu, X } from 'lucide-react';
import { useCart } from '@/components/cart/CartProvider';

const NAV_LINKS = [
  { href: '/#inicio', label: 'Inicio' },
  { href: '/tienda', label: 'Tienda' },
  { href: '/promociones', label: 'Promociones', highlight: true },
  { href: '/#cafes', label: 'Cafés' },
  { href: '/#drip-bags', label: 'Drip Bags' },
  { href: '/#historia', label: 'Nuestra Historia' },
  { href: '/#preparacion', label: 'Preparación' },
  { href: '/#contacto', label: 'Contacto' },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { count, openCart } = useCart();

  return (
    <header id="inicio" className="sticky top-0 z-50 bg-white border-b border-pochi-border shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">

        {/* LOGO */}
        <div className="flex items-center gap-2">
          <Link href="/" className="flex flex-col">
            <span className="text-2xl font-serif font-bold text-pochi-blue tracking-tight leading-none">
              Pochi
            </span>
            <span className="text-[9px] tracking-widest text-pochi-gray uppercase font-semibold mt-1">
              Coffee Roasters
            </span>
          </Link>
        </div>

        {/* NAVEGACIÓN DESKTOP */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-8 text-sm font-medium text-pochi-dark">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`hover:text-pochi-orange transition-colors ${link.highlight ? 'text-pochi-orange font-semibold' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* ACCIONES Y CARRITO */}
        <div className="flex items-center space-x-6 text-pochi-dark">
          <Link href="/tienda" aria-label="Buscar en la tienda" className="hover:text-pochi-orange transition-colors">
            <Search className="w-5 h-5 stroke-[1.8]" />
          </Link>

          <Link href="/admin" aria-label="Panel del encargado" className="hover:text-pochi-orange transition-colors">
            <User className="w-5 h-5 stroke-[1.8]" />
          </Link>

          <button
            onClick={openCart}
            aria-label={`Abrir carrito (${count} productos)`}
            className="relative hover:text-pochi-orange transition-colors"
          >
            <ShoppingBag className="w-5 h-5 stroke-[1.8]" />
            <span className="absolute -top-2 -right-2 bg-pochi-orange text-white text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center font-bold">
              {count}
            </span>
          </button>

          {/* BOTÓN MENÚ MOBILE */}
          <button
            className="lg:hidden text-pochi-dark"
            aria-label="Abrir menú"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* MENÚ DESPLEGABLE MOBILE */}
      {isMenuOpen && (
        <div className="lg:hidden bg-pochi-blue text-white px-6 py-6 space-y-4 border-t border-gray-800">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMenuOpen(false)}
              className="block text-base font-medium hover:text-pochi-orange"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
