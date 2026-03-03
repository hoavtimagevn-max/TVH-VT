import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Box } from 'lucide-react';

// Using some sample models from reliable sources for demonstration
const FURNITURE_LIBRARY = [
  {
    id: 'chair-1',
    name: 'Sheen Chair',
    category: 'Seating',
    thumbnail: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SheenChair/screenshot/screenshot.png',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SheenChair/glTF-Binary/SheenChair.glb'
  },
  {
    id: 'chair-2',
    name: 'Modern Chair',
    category: 'Seating',
    thumbnail: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/chair/thumbnail.png',
    url: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/chair/model.gltf'
  },
  {
    id: 'table-1',
    name: 'Wooden Table',
    category: 'Tables',
    thumbnail: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/table/thumbnail.png',
    url: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/table/model.gltf'
  },
  {
    id: 'lamp-1',
    name: 'Stained Glass Lamp',
    category: 'Lighting',
    thumbnail: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/StainedGlassLamp/screenshot/screenshot.png',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/StainedGlassLamp/glTF-Binary/StainedGlassLamp.glb'
  },
  {
    id: 'lantern',
    name: 'Lantern',
    category: 'Lighting',
    thumbnail: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Lantern/screenshot/screenshot.jpg',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Lantern/glTF-Binary/Lantern.glb'
  },
  {
    id: 'boombox',
    name: 'BoomBox',
    category: 'Decor',
    thumbnail: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/BoomBox/screenshot/screenshot.png',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/BoomBox/glTF-Binary/BoomBox.glb'
  },
  {
    id: 'avocado',
    name: 'Avocado Decor',
    category: 'Decor',
    thumbnail: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Avocado/screenshot/screenshot.jpg',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Avocado/glTF-Binary/Avocado.glb'
  },
  {
    id: 'duck',
    name: 'Rubber Duck',
    category: 'Decor',
    thumbnail: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/screenshot/screenshot.png',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/glTF-Binary/Duck.glb'
  }
];

const CATEGORIES = ['All', 'Seating', 'Tables', 'Lighting', 'Decor'];

interface ModelLibraryProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}

export function ModelLibrary({ isOpen, onClose, onSelect }: ModelLibraryProps) {
  const [activeCategory, setActiveCategory] = React.useState('All');

  const filteredModels = activeCategory === 'All' 
    ? FURNITURE_LIBRARY 
    : FURNITURE_LIBRARY.filter(m => m.category === activeCategory);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="absolute top-16 right-0 bottom-0 w-80 bg-gray-900 border-l border-gray-800 z-10 flex flex-col shadow-xl">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="h-full flex flex-col"
          >
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <h3 className="text-white font-medium flex items-center gap-2">
                <Box className="w-4 h-4 text-indigo-400" />
                Model Library
              </h3>
              <button 
                onClick={onClose}
                className="p-1 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Tabs */}
            <div className="p-2 border-b border-gray-800 flex gap-1 overflow-x-auto scrollbar-hide">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                    activeCategory === cat 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-2 gap-3">
                {filteredModels.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelect(item.url);
                      onClose();
                    }}
                    className="group flex flex-col bg-gray-800 rounded-lg overflow-hidden hover:ring-2 hover:ring-indigo-500 transition-all text-left"
                  >
                    <div className="aspect-square bg-gray-700 relative overflow-hidden">
                      <img 
                        src={item.thumbnail} 
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform group-hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="p-2">
                      <span className="text-xs text-gray-300 font-medium truncate block">
                        {item.name}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-800 text-xs text-gray-500 text-center">
              Sample models from Khronos Group
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
