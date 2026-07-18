import React from 'react';
import { Award, ShoppingBag } from 'lucide-react';

interface NavbarProps {
  // Static now - updated natively via DOM
}

export default function Navbar() {
  // Quick helper to scroll smoothly to sections
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-black/40 backdrop-blur-md border-b border-white/5 px-6 md:px-12 py-4 select-none">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* LOGO */}
        <div 
          onClick={() => scrollToSection('hero-sec')} 
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full border border-[#d4af37] flex items-center justify-center text-[#d4af37] font-semibold text-xs shadow-md shadow-amber-500/5 group-hover:bg-[#d4af37]/10 transition-all duration-300">
            KC
          </div>
          <div>
            <span className="font-display text-[#d4af37] text-md tracking-[0.2em] font-extrabold uppercase transition-all">
              KRYSTAL <span className="font-light text-white">COCOA</span>
            </span>
            <span className="block text-[7px] tracking-[0.4em] text-gray-500 font-mono uppercase">HÉRITAGE GRAND CRU</span>
          </div>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="hidden md:flex items-center gap-8 text-[11px] uppercase tracking-[0.25em] font-sans text-gray-400">
          <button 
            id="nav-btn-source"
            type="button" 
            onClick={() => scrollToSection('hero-sec')} 
            className="transition-all duration-300 hover:text-[#d4af37] cursor-pointer text-[#d4af37] border-b border-[#d4af37] pb-1"
          >
            L'Origine
          </button>
          
          <button 
            id="nav-btn-roasting"
            type="button" 
            onClick={() => scrollToSection('harvest-sec')} 
            className="transition-all duration-300 hover:text-[#d4af37] cursor-pointer"
          >
            Torréfaction
          </button>
          
          <button 
            id="nav-btn-collections"
            type="button" 
            onClick={() => scrollToSection('liquid-sec')} 
            className="transition-all duration-300 hover:text-[#d4af37] cursor-pointer"
          >
            Collections
          </button>
          
          <button 
            id="nav-btn-masterpiece"
            type="button" 
            onClick={() => scrollToSection('masterpiece-sec')} 
            className="transition-all duration-300 hover:text-[#d4af37] cursor-pointer"
          >
            Le Chef-d'œuvre
          </button>
        </nav>

        {/* ORDER BUTTON */}
        <div>
          <button
            type="button"
            onClick={() => scrollToSection('masterpiece-sec')}
            className="flex items-center gap-2 bg-[#d4af37] hover:bg-white text-black px-5 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300 shadow-lg shadow-amber-500/5 cursor-pointer"
          >
            <ShoppingBag className="w-3 h-3" />
            Acquérir
          </button>
        </div>

      </div>

      {/* HORIZONTAL INTERACTIVE PROGRESS BAR */}
      <div className="absolute bottom-0 left-0 right-0 w-full h-[2px] bg-white/5">
        <div 
          id="navbar-progress-bar"
          className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 transition-all duration-100 ease-out" 
          style={{ width: '0%' }} 
        />
        {/* Subtle dot representation of current scroll progress percentage */}
        <div 
          id="navbar-progress-dot"
          className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white border border-amber-500 shadow-md shadow-amber-500/50 transition-all duration-100 ease-out hidden sm:block"
          style={{ left: '0%' }}
        />
      </div>

    </header>
  );
}
