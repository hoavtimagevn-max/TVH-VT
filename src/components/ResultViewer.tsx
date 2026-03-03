import React, { useState, useRef, useEffect } from 'react';
import { Download, Maximize2, X, ZoomIn, ZoomOut, RotateCcw, ChevronDown, FileImage } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ResultViewerProps {
  resultImage: string;
  isGenerating?: boolean;
  progress?: {
    total: number;
    current: number;
    startTime: number;
  } | null;
}

export const ResultViewer = React.memo(function ResultViewer({ resultImage, isGenerating, progress }: ResultViewerProps) {
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [resetKey, setResetKey] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isGenerating && progress) {
      const interval = setInterval(() => {
        setElapsed(Math.floor((Date.now() - progress.startTime) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setElapsed(0);
    }
  }, [isGenerating, progress]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(event.target as Node)) {
        setIsDownloadMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const downloadAs = async (format: 'png' | 'jpeg' | 'webp') => {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = resultImage;
      await new Promise((resolve, reject) => { 
        img.onload = resolve; 
        img.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Fill white background for JPEGs (transparency turns black otherwise)
      if (format === 'jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      
      ctx.drawImage(img, 0, 0);
      
      const dataUrl = canvas.toDataURL(`image/${format}`, 0.92);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `virtual-staging-${Date.now()}.${format === 'jpeg' ? 'jpg' : format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setIsDownloadMenuOpen(false);
    } catch (err) {
      console.error("Failed to download image", err);
    }
  };

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale(s => Math.min(s + 0.5, 4));
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale(s => Math.max(s - 0.5, 1));
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale(1);
    setResetKey(k => k + 1);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="relative rounded-2xl overflow-hidden shadow-xl border border-gray-200 bg-white group">
          <img 
            src={resultImage} 
            alt="Staged room" 
            className="w-full h-auto object-contain bg-gray-50 cursor-zoom-in"
            onClick={() => setIsZoomOpen(true)}
          />
          
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 pointer-events-none" />
          
          {isGenerating && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-20">
              <div className="bg-white/95 backdrop-blur-md px-6 py-4 rounded-2xl shadow-xl flex flex-col items-center gap-3 min-w-[240px]">
                <div className="flex items-center gap-3 w-full">
                  <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin shrink-0" />
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-semibold text-indigo-900">
                        {progress ? `Generating ${progress.current + 1} of ${progress.total}` : 'Generating...'}
                      </span>
                      <span className="text-xs font-mono text-indigo-600">{elapsed}s</span>
                    </div>
                    {progress && (
                      <div className="w-full h-1.5 bg-indigo-100 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-indigo-600 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ 
                            width: `${Math.min(((progress.current + 0.1) / progress.total) * 100 + (elapsed % 5) * 2, 95)}%` 
                          }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 font-medium w-full text-center border-t border-slate-100 pt-2 mt-1">
                   {elapsed > 15 ? "Finalizing details..." : "Processing AI model..."}
                </div>
              </div>
            </div>
          )}
          
          <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-indigo-600/90 backdrop-blur-md text-white text-xs font-medium rounded-full shadow-lg z-10">
            AI Generated Result
          </div>

          <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
            <button
              onClick={() => setIsZoomOpen(true)}
              className="p-2 bg-white text-gray-900 rounded-full shadow-lg hover:bg-gray-50 transition-colors"
              title="Zoom Image"
            >
              <Maximize2 className="w-5 h-5" />
            </button>
            <div className="relative" ref={downloadMenuRef}>
              <button
                onClick={() => setIsDownloadMenuOpen(!isDownloadMenuOpen)}
                className="p-2 bg-white text-gray-900 rounded-full shadow-lg hover:bg-gray-50 transition-colors flex items-center gap-1"
                title="Download Options"
              >
                <Download className="w-5 h-5" />
                <ChevronDown className="w-3 h-3" />
              </button>

              <AnimatePresence>
                {isDownloadMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 top-full mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-20"
                  >
                    <div className="p-1">
                      <button
                        onClick={() => downloadAs('png')}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg flex items-center gap-2 transition-colors"
                      >
                        <div className="w-6 h-6 rounded bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold">PNG</div>
                        <span>High Quality</span>
                      </button>
                      <button
                        onClick={() => downloadAs('jpeg')}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg flex items-center gap-2 transition-colors"
                      >
                         <div className="w-6 h-6 rounded bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-bold">JPG</div>
                        <span>Small Size</span>
                      </button>
                      <button
                        onClick={() => downloadAs('webp')}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg flex items-center gap-2 transition-colors"
                      >
                         <div className="w-6 h-6 rounded bg-green-100 text-green-600 flex items-center justify-center text-[10px] font-bold">WEBP</div>
                        <span>Web Ready</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {isZoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center overflow-hidden"
            onClick={() => setIsZoomOpen(false)}
          >
            <div className="absolute top-4 right-4 z-50">
               <button
                onClick={() => setIsZoomOpen(false)}
                className="p-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div 
                className="relative w-full h-full flex items-center justify-center p-4 sm:p-8"
                ref={containerRef}
            >
                <motion.img
                    key={resetKey}
                    src={resultImage}
                    alt="Zoomed result"
                    className="max-w-full max-h-full object-contain cursor-grab active:cursor-grabbing"
                    animate={{ scale }}
                    transition={{ type: "spring", stiffness: 200, damping: 20 }}
                    drag
                    dragConstraints={containerRef}
                    dragElastic={0.2}
                    onClick={(e) => e.stopPropagation()}
                />
            </div>

            <div 
              className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white/10 backdrop-blur-md px-6 py-3 rounded-full border border-white/20 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
                <button 
                    onClick={handleZoomOut}
                    className="p-2 text-white hover:text-indigo-300 transition-colors disabled:opacity-30"
                    disabled={scale <= 1}
                    title="Zoom Out"
                >
                    <ZoomOut className="w-5 h-5" />
                </button>
                <span className="text-white font-mono text-sm w-12 text-center select-none">
                    {Math.round(scale * 100)}%
                </span>
                <button 
                    onClick={handleZoomIn}
                    className="p-2 text-white hover:text-indigo-300 transition-colors disabled:opacity-30"
                    disabled={scale >= 4}
                    title="Zoom In"
                >
                    <ZoomIn className="w-5 h-5" />
                </button>
                <div className="w-px h-4 bg-white/20 mx-2" />
                <button 
                    onClick={handleReset}
                    className="p-2 text-white hover:text-indigo-300 transition-colors"
                    title="Reset View"
                >
                    <RotateCcw className="w-5 h-5" />
                </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
});
