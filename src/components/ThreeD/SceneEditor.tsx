import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useThree, useLoader } from '@react-three/fiber';
import { TransformControls, useTexture, Html, OrbitControls } from '@react-three/drei';
import { TextureLoader } from 'three';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { X, Check, Upload, Box, Move, RotateCw, Maximize, Library, Palette } from 'lucide-react';
import { motion } from 'motion/react';
import { ModelLibrary } from './ModelLibrary';
import { TexturePicker } from './TexturePicker';

interface ModelProps {
  url: string;
  textureUrl?: string;
  isSelected: boolean;
  onSelect: () => void;
  onChange: () => void;
}

// Wrapper to handle selection state for TransformControls
function DraggableModel({ url, textureUrl, isSelected, onSelect, mode }: { url: string, textureUrl?: string, isSelected: boolean, onSelect: () => void, mode: 'translate' | 'rotate' | 'scale' }) {
  const gltf = useLoader(GLTFLoader, url);
  const texture = textureUrl ? useLoader(TextureLoader, textureUrl) : null;
  
  // Apply texture if provided
  if (texture) {
    gltf.scene.traverse((child: any) => {
      if (child.isMesh) {
        child.material.map = texture;
        child.material.needsUpdate = true;
      }
    });
  }

  return (
    <>
      {isSelected && (
        <TransformControls 
          object={gltf.scene} 
          mode={mode}
        />
      )}
      <primitive 
        object={gltf.scene} 
        onClick={(e: any) => {
          e.stopPropagation();
          onSelect();
        }}
      />
    </>
  );
}

function Background({ imageSrc }: { imageSrc: string }) {
  const texture = useTexture(imageSrc) as THREE.Texture;
  const { viewport } = useThree();
  
  // Calculate scale to fit image within viewport while maintaining aspect ratio
  const imgAspect = (texture.image as HTMLImageElement).width / (texture.image as HTMLImageElement).height;
  const viewAspect = viewport.width / viewport.height;
  
  let scale: [number, number, number] = [1, 1, 1];
  if (imgAspect > viewAspect) {
    scale = [viewport.width, viewport.width / imgAspect, 1];
  } else {
    scale = [viewport.height * imgAspect, viewport.height, 1];
  }

  return (
    <mesh position={[0, 0, -1]} scale={scale}>
      <planeGeometry />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

interface SceneEditorProps {
  imageSrc: string;
  onSave: (image: string) => void;
  onClose: () => void;
}

export function SceneEditor({ imageSrc, onSave, onClose }: SceneEditorProps) {
  const [models, setModels] = useState<{ id: string; url: string; textureUrl?: string }[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [transformMode, setTransformMode] = useState<'translate' | 'rotate' | 'scale'>('translate');
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isTexturePickerOpen, setIsTexturePickerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleModelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setModels([...models, { id: Math.random().toString(), url }]);
    }
  };

  const handleLibrarySelect = (url: string) => {
    setModels([...models, { id: Math.random().toString(), url }]);
  };

  const handleTextureSelect = (textureUrl: string) => {
    if (selectedId) {
      setModels(models.map(m => 
        m.id === selectedId ? { ...m, textureUrl } : m
      ));
    }
  };

  const handleSave = () => {
    onClose();
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/90 flex flex-col"
    >
      {/* Toolbar */}
      <div className="h-16 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 z-20 relative">
        <div className="flex items-center gap-4">
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
          <span className="text-white font-medium">3D Furniture Placement</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex bg-gray-800 rounded-lg p-1">
            <button 
              onClick={() => setTransformMode('translate')}
              className={`p-2 rounded ${transformMode === 'translate' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'}`}
              title="Move"
            >
              <Move className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setTransformMode('rotate')}
              className={`p-2 rounded ${transformMode === 'rotate' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'}`}
              title="Rotate"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setTransformMode('scale')}
              className={`p-2 rounded ${transformMode === 'scale' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'}`}
              title="Scale"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </div>

          <div className="h-8 w-px bg-gray-700" />

          <button 
            onClick={() => {
              setIsLibraryOpen(false);
              setIsTexturePickerOpen(!isTexturePickerOpen);
            }}
            disabled={!selectedId}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
              isTexturePickerOpen ? 'bg-indigo-600 text-white' : 'bg-gray-800 hover:bg-gray-700 text-white disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
          >
            <Palette className="w-4 h-4" />
            Materials
          </button>

          <button 
            onClick={() => {
              setIsTexturePickerOpen(false);
              setIsLibraryOpen(!isLibraryOpen);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
              isLibraryOpen ? 'bg-indigo-600 text-white' : 'bg-gray-800 hover:bg-gray-700 text-white'
            }`}
          >
            <Library className="w-4 h-4" />
            Library
          </button>

          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={handleModelUpload}
          />

          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            <Check className="w-4 h-4" />
            Done
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative bg-gray-950 overflow-hidden flex">
        {/* Canvas Area */}
        <div className="flex-1 relative">
          <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 5]} intensity={1} />
            
            <Background imageSrc={imageSrc} />
            
            {models.map((model) => (
              <DraggableModel 
                key={model.id}
                url={model.url}
                textureUrl={model.textureUrl}
                isSelected={selectedId === model.id}
                onSelect={() => setSelectedId(model.id)}
                mode={transformMode}
              />
            ))}
            
            <OrbitControls makeDefault />
          </Canvas>
          
          {models.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center text-gray-500">
                <Box className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Select a model from the library or upload a .glb file</p>
              </div>
            </div>
          )}
        </div>

        {/* Sidebars */}
        <ModelLibrary 
          isOpen={isLibraryOpen} 
          onClose={() => setIsLibraryOpen(false)} 
          onSelect={handleLibrarySelect}
        />
        
        <TexturePicker
          isOpen={isTexturePickerOpen}
          onClose={() => setIsTexturePickerOpen(false)}
          onSelect={handleTextureSelect}
        />
      </div>
    </motion.div>
  );
}
