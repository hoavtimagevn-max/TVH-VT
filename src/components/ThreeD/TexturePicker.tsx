import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Palette } from 'lucide-react';

const TEXTURES = [
  {
    id: 'wood-oak',
    name: 'Oak Wood',
    url: 'https://images.unsplash.com/photo-1543487945-139a97f3b7d7?auto=format&fit=crop&w=300&q=80',
    color: '#A08060'
  },
  {
    id: 'wood-dark',
    name: 'Dark Walnut',
    url: 'https://images.unsplash.com/photo-1519947486511-46149fa0a254?auto=format&fit=crop&w=300&q=80',
    color: '#4A3728'
  },
  {
    id: 'wood-pine',
    name: 'Pine Wood',
    url: 'https://images.unsplash.com/photo-1595846519845-68e298c2edd8?auto=format&fit=crop&w=300&q=80',
    color: '#E5C6A0'
  },
  {
    id: 'fabric-grey',
    name: 'Grey Fabric',
    url: 'https://images.unsplash.com/photo-1560538245-4a702e5a8a93?auto=format&fit=crop&w=300&q=80',
    color: '#808080'
  },
  {
    id: 'fabric-blue',
    name: 'Blue Velvet',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=300&q=80',
    color: '#1A237E'
  },
  {
    id: 'leather-brown',
    name: 'Brown Leather',
    url: 'https://images.unsplash.com/photo-1550254478-ead40cc54513?auto=format&fit=crop&w=300&q=80',
    color: '#8D6E63'
  },
  {
    id: 'metal-gold',
    name: 'Brushed Gold',
    url: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=300&q=80',
    color: '#FFD700'
  },
  {
    id: 'metal-black',
    name: 'Matte Black',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=300&q=80', // Placeholder
    color: '#212121'
  }
];

interface TexturePickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (textureUrl: string, color?: string) => void;
}

export function TexturePicker({ isOpen, onClose, onSelect }: TexturePickerProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="absolute top-16 right-0 bottom-0 w-64 bg-gray-900 border-l border-gray-800 z-10 flex flex-col shadow-xl">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="h-full flex flex-col"
          >
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <h3 className="text-white font-medium flex items-center gap-2">
                <Palette className="w-4 h-4 text-indigo-400" />
                Materials
              </h3>
              <button 
                onClick={onClose}
                className="p-1 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-2 gap-3">
                {TEXTURES.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelect(item.url, item.color);
                      onClose();
                    }}
                    className="group flex flex-col bg-gray-800 rounded-lg overflow-hidden hover:ring-2 hover:ring-indigo-500 transition-all text-left"
                  >
                    <div className="aspect-square bg-gray-700 relative overflow-hidden">
                      <img 
                        src={item.url} 
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform group-hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                      {/* Color overlay for tinting if needed, though we use the image */}
                      <div 
                        className="absolute inset-0 opacity-20 mix-blend-overlay" 
                        style={{ backgroundColor: item.color }}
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
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
