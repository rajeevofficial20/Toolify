import React, { Suspense, lazy } from 'react';

const PdfToolUI = lazy(() => import('./PdfToolUI'));
const ImageToolUI = lazy(() => import('./ImageToolUI'));
const TextToolUI = lazy(() => import('./TextToolUI'));
const CalculatorToolUI = lazy(() => import('./CalculatorToolUI'));
const DevToolUI = lazy(() => import('./DevToolUI'));
const SeoToolUI = lazy(() => import('./SeoToolUI'));
const VideoToolUI = lazy(() => import('./VideoToolUI'));
const AudioToolUI = lazy(() => import('./AudioToolUI'));

const UI_BY_CATEGORY = {
  pdf: PdfToolUI,
  image: ImageToolUI,
  text: TextToolUI,
  calculators: CalculatorToolUI,
  developer: DevToolUI,
  seo: SeoToolUI,
  video: VideoToolUI,
  audio: AudioToolUI,
};

export default function ToolWorkspace({ tool }) {
  const Component = UI_BY_CATEGORY[tool.category];
  if (!Component) return <div className="text-sm text-red-600">No workspace registered for category: {tool.category}</div>;
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-500">Loading {tool.name} engine...</div>}>
      <Component tool={tool} />
    </Suspense>
  );
}
