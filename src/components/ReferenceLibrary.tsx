import React, { useRef } from 'react';
import { X, Image as ImageIcon, Upload, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Curated list of reference styles organized by category
const REFERENCE_CATALOGUE = {
  'Living Room': [
    {
      id: 'scandi-living',
      title: 'Scandinavian Living Room',
      url: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'boho-living',
      title: 'Bohemian Living Area',
      url: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'farmhouse-living',
      title: 'Rustic Farmhouse Living',
      url: 'https://images.unsplash.com/photo-1484154218962-a1c002085d2f?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'modern-living',
      title: 'Modern Luxury Living',
      url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80'
    }
  ],
  'Bedroom': [
    {
      id: 'modern-bedroom',
      title: 'Modern Minimalist Bedroom',
      url: 'https://images.unsplash.com/photo-1616594039964-40891a909d99?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'coastal-bedroom',
      title: 'Coastal Bedroom',
      url: 'https://images.unsplash.com/photo-1505693416388-b0346efee535?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'luxury-bedroom',
      title: 'Luxury Master Suite',
      url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80'
    }
  ],
  'Dining Room': [
    {
      id: 'lux-dining',
      title: 'Luxury Dining Room',
      url: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'scandi-dining',
      title: 'Nordic Dining Area',
      url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80'
    }
  ],
  'Outdoor': [
    {
      id: 'modern-patio',
      title: 'Modern Patio',
      url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'garden-lounge',
      title: 'Garden Lounge Area',
      url: 'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=800&q=80'
    }
  ],
  'Decor & Others': [
    {
      id: 'indus-kitchen',
      title: 'Industrial Kitchen',
      url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'classic-office',
      title: 'Classic Home Office',
      url: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=80'
    }
  ]
};

interface ReferenceLibraryProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (imageUrl: string) => void;
}

export function ReferenceLibrary({ isOpen, onClose, onSelect }: ReferenceLibraryProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeCategory, setActiveCategory] = React.useState<keyof typeof REFERENCE_CATALOGUE>('Living Room');

  const handleSelect = async (url: string) => {
    try {
      // Fetch the image and convert to base64 to match the upload format
      const response = await fetch(url);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          onSelect(reader.result as string);
          onClose();
        }
      };
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error("Error loading image:", error);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          onSelect(e.target.result as string);
          onClose();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-4xl max-h-[85vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white sticky top-0 z-10">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-indigo-600" />
                  Reference Catalogue
                </h2>
                <p className="text-sm text-gray-500">Choose a style reference or upload your own</p>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Tabs */}
            <div className="px-6 py-3 bg-white border-b border-gray-100 flex gap-2 overflow-x-auto no-scrollbar">
              {Object.keys(REFERENCE_CATALOGUE).map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category as keyof typeof REFERENCE_CATALOGUE)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                    activeCategory === category
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Grid */}
            <div className="overflow-y-auto p-6 bg-gray-50 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Upload Button Card */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="group flex flex-col bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md border-2 border-dashed border-gray-300 hover:border-indigo-400 transition-all text-left h-full min-h-[200px]"
                >
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">Upload from Device</h3>
                    <p className="text-sm text-gray-500">Use your own image as reference</p>
                  </div>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileUpload}
                />

                {REFERENCE_CATALOGUE[activeCategory].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.url)}
                    className="group flex flex-col bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md border border-gray-200 hover:border-indigo-300 transition-all text-left"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-gray-100 relative">
                      <img
                        src={item.url}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                        <span className="text-white font-medium text-sm">Use Reference</span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">
                        {item.title}
                      </h3>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-100 bg-gray-50 text-center text-xs text-gray-400">
              Images sourced from Unsplash for demonstration.
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
