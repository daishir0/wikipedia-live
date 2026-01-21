'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useWikipediaStream } from '@/hooks/useWikipediaStream';
import FloatingTitles from '@/components/FloatingTitles';
import EditDetailPopup from '@/components/EditDetailPopup';
import MenuButton from '@/components/MenuButton';
import UnifiedPanel from '@/components/UnifiedPanel';

// Dynamic import for globe to avoid SSR issues
const GlobeVisualization = dynamic(
  () => import('@/components/GlobeVisualization'),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-screen w-screen bg-black">
        <div className="text-center">
          <div className="text-white text-2xl mb-4">Loading Wikipedia Live...</div>
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      </div>
    ),
  }
);

// WebGL detection
function isWebGLSupported(): boolean {
  if (typeof window === 'undefined') return true;

  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

// Fallback component for browsers without WebGL
function WebGLFallback() {
  return (
    <div className="flex items-center justify-center h-screen w-screen bg-gray-900">
      <div className="text-center max-w-md px-4">
        <div className="text-6xl mb-6">🌍</div>
        <h1 className="text-white text-2xl font-bold mb-4">
          WebGL Not Supported
        </h1>
        <p className="text-gray-400 mb-6">
          Your browser does not support WebGL, which is required to display the
          3D globe visualization. Please try using a modern browser like Chrome,
          Firefox, Edge, or Safari.
        </p>
        <div className="text-gray-500 text-sm">
          Wikipedia Live requires WebGL for 3D rendering
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // Initialize Wikipedia stream
  useWikipediaStream();

  // Check WebGL support on mount
  useEffect(() => {
    setMounted(true);
    setWebGLSupported(isWebGLSupported());
  }, []);

  // Show loading while checking
  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-black">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // Show fallback if WebGL not supported
  if (!webGLSupported) {
    return <WebGLFallback />;
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-black">
      {/* 3D Globe - Full screen */}
      <GlobeVisualization />

      {/* Floating Titles (drifting from geographic position) */}
      <FloatingTitles />

      {/* Menu Button (top right) */}
      <MenuButton onClick={() => setIsPanelOpen(true)} />

      {/* Unified Slide-in Panel */}
      <UnifiedPanel isOpen={isPanelOpen} onClose={() => setIsPanelOpen(false)} />

      {/* Edit Detail Popup */}
      <EditDetailPopup />
    </main>
  );
}
