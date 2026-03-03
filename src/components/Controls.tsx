import React, { useState, useRef, useEffect } from 'react';
import { Wand2, Loader2, Eraser, Armchair, Palette, ImagePlus, X, Box, Library, Layers, ScanLine, Eye } from 'lucide-react';
import { PRESET_STYLES, TEXTURE_PRESETS } from '../constants';
import { StyleGuide } from './StyleGuide';
import { ReferenceLibrary } from './ReferenceLibrary';

interface ControlsProps {
  prompt: string;
  setPrompt: React.Dispatch<React.SetStateAction<string>>;
  aspectRatio: string;
  setAspectRatio: (ratio: string) => void;
  quality: 'low' | 'medium' | 'high' | 'ultra' | 'match_input' | 'hd' | 'fhd' | '6k';
  setQuality: (quality: 'low' | 'medium' | 'high' | 'ultra' | 'match_input' | 'hd' | 'fhd' | '6k') => void;
  model: string;
  setModel: (model: string) => void;
  mode: 'staging' | 'removal' | 'floorplan' | 'renovation' | 'texture';
  setMode: (mode: 'staging' | 'removal' | 'floorplan' | 'renovation' | 'texture') => void;
  floorplanView?: 'top-down' | 'isometric' | 'perspective';
  setFloorplanView?: (view: 'top-down' | 'isometric' | 'perspective') => void;
  referenceImage: string | null;
  setReferenceImage: (image: string | null) => void;
  wallThickness: number;
  setWallThickness: (val: number) => void;
  windowHeight: number;
  setWindowHeight: (val: number) => void;
  onOpen3DEditor: () => void;
  onGenerate: () => void;
  isGenerating: boolean;
  isDisabled: boolean;
}

const ASPECT_RATIOS = [
  { label: "Original (Khung ảnh gốc)", value: "original" },
  { label: "1:1 Square", value: "1:1" },
  { label: "3:2 Landscape", value: "3:2" },
  { label: "3:4 Portrait", value: "3:4" },
  { label: "4:3 Landscape", value: "4:3" },
  { label: "9:16 Tall", value: "9:16" },
  { label: "16:9 Wide", value: "16:9" },
];

const QUALITIES = [
  { label: "Fast (Low Res)", value: "low" },
  { label: "1K Resolution (1024px)", value: "medium" },
  { label: "HD (1024x768)", value: "hd" },
  { label: "2K Resolution (2048px)", value: "high" },
  { label: "Full HD (1920x1080)", value: "fhd" },
  { label: "4K Resolution (4096px)", value: "ultra" },
  { label: "6K Resolution (6144px)", value: "6k" },
  { label: "Match Input Resolution", value: "match_input" },
] as const;

const MODELS = [
  { label: "Gemini 2.5 Flash (Standard)", value: "gemini-2.5-flash-image" },
  { label: "Gemini 3.1 Flash Image (Preview)", value: "gemini-3.1-flash-image-preview" },
  { label: "Gemini 3 Pro Image (Preview)", value: "gemini-3-pro-image-preview" },
];

export const Controls = React.memo(function Controls({ 
  prompt, 
  setPrompt, 
  aspectRatio, 
  setAspectRatio, 
  quality, 
  setQuality, 
  model, 
  setModel, 
  mode, 
  setMode, 
  floorplanView,
  setFloorplanView,
  referenceImage, 
  setReferenceImage, 
  wallThickness,
  setWallThickness,
  windowHeight,
  setWindowHeight,
  onOpen3DEditor, 
  onGenerate, 
  isGenerating, 
  isDisabled 
}: ControlsProps) {
  const [isStyleGuideOpen, setIsStyleGuideOpen] = useState(false);
  const [isReferenceLibraryOpen, setIsReferenceLibraryOpen] = useState(false);
  const [localPrompt, setLocalPrompt] = useState(prompt);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync local prompt when parent prompt changes (e.g. from style guide or preset)
  useEffect(() => {
    setLocalPrompt(prompt);
  }, [prompt]);

  // Debounce updates to parent prompt to prevent excessive re-renders
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localPrompt !== prompt) {
        setPrompt(localPrompt);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localPrompt, setPrompt, prompt]);

  const handleStyleSelect = (style: string) => {
    // We update parent directly for style selection, which will sync back to local
    setPrompt((prev) => {
      if (!prev) return style;
      if (prev.includes(style)) return prev;
      return `${prev}, ${style}`;
    });
  };

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setReferenceImage(e.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Selection */}
      <div className="bg-slate-100 p-1 rounded-xl flex gap-1">
        <button
          onClick={() => setMode('staging')}
          className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            mode === 'staging'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Armchair className="w-3.5 h-3.5" />
          Staging
        </button>
        <button
          onClick={() => setMode('renovation')}
          className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            mode === 'renovation'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          Renovation
        </button>
        <button
          onClick={() => setMode('removal')}
          className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            mode === 'removal'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Eraser className="w-3.5 h-3.5" />
          Removal
        </button>
        <button
          onClick={() => setMode('floorplan')}
          className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            mode === 'floorplan'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          Floorplan
        </button>
        <button
          onClick={() => setMode('texture')}
          className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            mode === 'texture'
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Texture
        </button>
      </div>

      <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
        <label className="block text-sm font-medium text-blue-900 mb-2">
          {mode === 'staging' ? 'Interior Style & Description' 
           : mode === 'renovation' ? 'Renovation Goals'
           : mode === 'removal' ? 'Removal Instructions' 
           : mode === 'texture' ? 'Texture Description'
           : 'Floorplan Style'}
        </label>
        <textarea
          value={localPrompt}
          onChange={(e) => setLocalPrompt(e.target.value)}
          placeholder={
            mode === 'staging' 
              ? "e.g., A cozy modern living room with a beige sofa, wooden coffee table, and warm lighting..."
              : mode === 'renovation'
                ? "e.g., Remodel this kitchen with white marble countertops, navy blue cabinets, and brass hardware..."
              : mode === 'removal'
                ? "e.g., Remove all furniture and make the room empty..."
              : mode === 'texture'
                ? "e.g., Create a seamless oak wood texture with natural grain patterns..."
                : "e.g., Convert this 2D floorplan into a realistic 3D isometric view with modern furniture..."
          }
          className="w-full h-32 px-4 py-3 rounded-xl border border-blue-200 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all resize-none text-slate-800 placeholder-slate-400"
          disabled={isGenerating}
        />
      </div>

      {mode === 'staging' && (
        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider">
            Advanced Tools
          </label>
          
          <div className="grid grid-cols-2 gap-3">
            {/* Reference Image Upload */}
            {!referenceImage ? (
              <div className="flex gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-3 px-2 rounded-xl border-2 border-dashed border-slate-700 hover:border-orange-500 hover:bg-orange-950/20 text-slate-500 hover:text-orange-400 transition-all flex flex-col items-center justify-center gap-1 text-xs font-medium text-center h-24"
                >
                  <ImagePlus className="w-5 h-5" />
                  <span>Upload Ref</span>
                </button>
                <button
                  onClick={() => setIsReferenceLibraryOpen(true)}
                  className="flex-1 py-3 px-2 rounded-xl border-2 border-dashed border-slate-700 hover:border-orange-500 hover:bg-orange-950/20 text-slate-500 hover:text-orange-400 transition-all flex flex-col items-center justify-center gap-1 text-xs font-medium text-center h-24"
                >
                  <Library className="w-5 h-5" />
                  <span>Catalogue</span>
                </button>
              </div>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-slate-700 group h-24">
                <img 
                  src={referenceImage} 
                  alt="Reference style" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    onClick={() => setReferenceImage(null)}
                    className="p-1.5 bg-slate-800 text-red-400 rounded-full hover:bg-slate-700 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleReferenceUpload}
            />

            {/* 3D Editor Trigger */}
            <button
              onClick={onOpen3DEditor}
              className="py-3 px-4 rounded-xl border-2 border-dashed border-slate-700 hover:border-orange-500 hover:bg-orange-950/20 text-slate-500 hover:text-orange-400 transition-all flex flex-col items-center justify-center gap-1 text-xs font-medium text-center h-24"
            >
              <Box className="w-5 h-5" />
              <span>Place 3D Models</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">
            AI Model
          </label>
          <div className="grid grid-cols-1 gap-2">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              disabled={isGenerating}
              className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
            >
              {MODELS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">
            Aspect Ratio
          </label>
          <div className="grid grid-cols-1 gap-2">
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value)}
              disabled={isGenerating}
              className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
            >
              {ASPECT_RATIOS.map((ratio) => (
                <option key={ratio.value} value={ratio.value}>
                  {ratio.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">
            Quality
          </label>
          <div className="grid grid-cols-1 gap-2">
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as any)}
              disabled={isGenerating}
              className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
            >
              {QUALITIES.map((q) => (
                <option key={q.value} value={q.value}>
                  {q.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {mode === 'texture' && (
        <div className="bg-slate-100 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <label className="block text-xs font-medium text-slate-600 uppercase tracking-wider">
              Texture Source
            </label>
            {!referenceImage ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
              >
                <ImagePlus className="w-3 h-3" />
                Upload Custom
              </button>
            ) : (
              <button
                onClick={() => setReferenceImage(null)}
                className="text-xs text-red-600 hover:text-red-800 font-medium flex items-center gap-1"
              >
                <X className="w-3 h-3" />
                Clear Custom
              </button>
            )}
          </div>

          {referenceImage && (
            <div className="mb-4 relative rounded-lg overflow-hidden border border-slate-300 h-24 bg-white">
              <img src={referenceImage} alt="Custom texture" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                <span className="text-white text-[10px] font-bold uppercase tracking-widest bg-black/40 px-2 py-1 rounded">Custom Source</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {TEXTURE_PRESETS.map((texture) => (
              <button
                key={texture.id}
                onClick={() => setPrompt(texture.prompt)}
                disabled={isGenerating}
                className={`px-3 py-2 text-xs rounded-lg transition-all border text-left flex flex-col gap-0.5 ${
                  prompt === texture.prompt
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="font-semibold">{texture.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'floorplan' && (
        <div className="grid grid-cols-1 gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                Wall Thickness (mm)
              </label>
              <input
                type="number"
                value={wallThickness}
                onChange={(e) => setWallThickness(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                Window Sill (mm)
              </label>
              <input
                type="number"
                value={windowHeight}
                onChange={(e) => setWindowHeight(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
              />
            </div>
          </div>
        </div>
      )}

      {mode === 'staging' && (
        <div className="bg-stone-100 p-4 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between mb-3">
            <label className="block text-xs font-medium text-stone-600 uppercase tracking-wider">
              Quick Styles
            </label>
            <button
              onClick={() => setIsStyleGuideOpen(true)}
              className="text-xs text-stone-600 hover:text-stone-800 font-medium flex items-center gap-1"
            >
              <Palette className="w-3 h-3" />
              View Style Guide
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_STYLES.map((style) => (
              <button
                key={style}
                onClick={() => handleStyleSelect(style)}
                disabled={isGenerating}
                className="px-3 py-1.5 text-sm bg-white hover:bg-stone-50 text-stone-700 rounded-full transition-colors border border-stone-200 hover:border-stone-300 shadow-sm"
              >
                + {style}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={onGenerate}
        disabled={isDisabled || isGenerating}
        className={`
          w-full py-4 px-6 rounded-xl flex items-center justify-center gap-2 font-medium text-lg transition-all
          ${isDisabled || isGenerating
            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
            : 'bg-orange-600 hover:bg-orange-700 text-white shadow-lg hover:shadow-orange-500/25 active:scale-[0.98]'
          }
        `}
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            {mode === 'staging' ? 'Staging Room...' : 'Removing Objects...'}
          </>
        ) : (
          <>
            {mode === 'staging' ? <Wand2 className="w-5 h-5" /> : <Eraser className="w-5 h-5" />}
            {mode === 'staging' ? 'Generate Virtual Staging' : 'Remove Objects'}
          </>
        )}
      </button>

      <StyleGuide 
        isOpen={isStyleGuideOpen} 
        onClose={() => setIsStyleGuideOpen(false)} 
        onSelect={handleStyleSelect}
      />
      
      <ReferenceLibrary
        isOpen={isReferenceLibraryOpen}
        onClose={() => setIsReferenceLibraryOpen(false)}
        onSelect={setReferenceImage}
      />
    </div>
  );
});
