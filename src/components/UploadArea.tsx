import React, { useCallback, useState } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UploadAreaProps {
  onImageSelect: (file: File, base64: string) => void;
  selectedImage: string | null;
  onClear: () => void;
  additionalRef1: string | null;
  setAdditionalRef1: (image: string | null) => void;
  additionalRef2: string | null;
  setAdditionalRef2: (image: string | null) => void;
  referenceImage: string | null;
  setReferenceImage: (image: string | null) => void;
  mode: 'staging' | 'removal' | 'floorplan' | 'renovation' | 'texture';
}

export const UploadArea = React.memo(function UploadArea({ 
  onImageSelect, 
  selectedImage, 
  onClear,
  additionalRef1,
  setAdditionalRef1,
  additionalRef2,
  setAdditionalRef2,
  referenceImage,
  setReferenceImage,
  mode
}: UploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }, []);

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        onImageSelect(file, e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full">
      <AnimatePresence mode="wait">
        {!selectedImage ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`
              relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200 ease-in-out
              ${isDragging 
                ? 'border-indigo-500 bg-indigo-50/50' 
                : 'border-gray-300 hover:border-gray-400 bg-gray-50'
              }
            `}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept="image/*"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileInput}
            />
            <div className="flex flex-col items-center gap-4 pointer-events-none">
              <div className={`p-4 rounded-full ${isDragging ? 'bg-indigo-100 text-indigo-600' : 'bg-white text-gray-400 shadow-sm'}`}>
                <Upload className="w-8 h-8" />
              </div>
              <div>
                <p className="text-lg font-medium text-gray-900">
                  {mode === 'texture' ? 'Drop material image here' : 
                   mode === 'floorplan' ? 'Drop 2D floorplan here' : 
                   'Drop your empty room here'}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  or click to browse files
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative rounded-2xl overflow-hidden shadow-lg border border-gray-200 bg-white"
          >
            <img 
              src={selectedImage} 
              alt="Original room" 
              className="w-full h-auto max-h-[500px] object-contain bg-gray-100"
            />
            <button
              onClick={onClear}
              className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm hover:bg-white text-gray-700 rounded-full shadow-sm transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-black/70 backdrop-blur-md text-white text-xs font-medium rounded-full">
              {mode === 'texture' ? 'Material Source' : 
               mode === 'floorplan' ? '2D Floorplan Source' : 
               'Original Room'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
