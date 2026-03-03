import React, { useState, useEffect, useCallback } from 'react';
import { UploadArea } from './components/UploadArea';
import { Controls } from './components/Controls';
import { ResultViewer } from './components/ResultViewer';
import { MaskEditor } from './components/MaskEditor';
import { SceneEditor } from './components/ThreeD/SceneEditor';
import { CostDashboard } from './components/CostDashboard';
import { generateStagedImage } from './services/gemini';
import { Armchair, Sparkles, Eraser, History, Clock } from 'lucide-react';
import { CostMetrics, ProjectStats, calculateCost, estimateTokens } from './utils/cost';

interface HistoryItem {
  id: string;
  originalImage: string;
  resultImage: string;
  resultText?: string;
  prompt: string;
  mode: string;
  timestamp: number;
  cost: CostMetrics;
}

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [originalDimensions, setOriginalDimensions] = useState<{ width: number; height: number } | null>(null);
  const [maskImage, setMaskImage] = useState<string | null>(null);
  const [isMaskEditorOpen, setIsMaskEditorOpen] = useState(false);
  const [isSceneEditorOpen, setIsSceneEditorOpen] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [resultImages, setResultImages] = useState<string[]>([]);
  const [selectedResultIndex, setSelectedResultIndex] = useState(0);
  const [resultText, setResultText] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [prompt, setPrompt] = useState<string>("");
  const [wallThickness, setWallThickness] = useState<number>(200);
  const [windowHeight, setWindowHeight] = useState<number>(900);
  const [aspectRatio, setAspectRatio] = useState<string>("original");
  const [quality, setQuality] = useState<'low' | 'medium' | 'high' | 'ultra' | 'match_input' | 'hd' | 'fhd' | '6k'>("low");
  const [model, setModel] = useState<string>("gemini-2.5-flash-image");
  const [mode, setMode] = useState<'staging' | 'removal' | 'floorplan' | 'renovation' | 'texture'>('staging');
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [additionalRef1, setAdditionalRef1] = useState<string | null>(null);
  const [additionalRef2, setAdditionalRef2] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<{
    total: number;
    current: number;
    startTime: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cost Tracking State
  const [estimatedCost, setEstimatedCost] = useState<CostMetrics | null>(null);
  const [actualCost, setActualCost] = useState<CostMetrics | null>(null);
  const [projectStats, setProjectStats] = useState<ProjectStats>({
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCost: 0,
    requestCount: 0
  });

  // Effect to update estimation when inputs change
  useEffect(() => {
    if (!selectedImage) {
      setEstimatedCost(null);
      return;
    }

    let imageCount = 1; // Base image
    if (referenceImage) imageCount++;
    if (additionalRef1) imageCount++;
    if (additionalRef2) imageCount++;
    if (maskImage) imageCount++;

    // We generate 2 images, so output count is 2
    const estimation = estimateTokens(prompt, imageCount, 2);
    // Double the input because we send 2 parallel requests
    const cost = calculateCost(estimation.input * 2, estimation.output);
    setEstimatedCost(cost);

  }, [selectedImage, prompt, referenceImage, additionalRef1, additionalRef2, maskImage]);

  const handleImageSelect = useCallback((file: File, base64: string) => {
    const img = new Image();
    img.onload = () => {
      setOriginalDimensions({ width: img.width, height: img.height });
      // If it's not 'original', we can auto-detect
      if (aspectRatio !== 'original') {
        const detectedRatio = getClosestAspectRatio(img.width, img.height);
        setAspectRatio(detectedRatio);
      }
      setSelectedImage(base64);
      setMaskImage(null);
      setReferenceImage(null);
      setAdditionalRef1(null);
      setAdditionalRef2(null);
      setResultImage(null);
      setResultImages([]);
      setSelectedResultIndex(0);
      setResultText(null);
      setActualCost(null);
      setError(null);
    };
    img.src = base64;
  }, [aspectRatio]);

  const handleMaskSave = useCallback((maskBase64: string) => {
    setMaskImage(maskBase64);
    setIsMaskEditorOpen(false);
  }, []);

  const handleSceneSave = useCallback((sceneImage: string) => {
    // For now, we just close the editor. 
    // In a full implementation, we would use the sceneImage as a guide or reference.
    setIsSceneEditorOpen(false);
  }, []);

  const getClosestAspectRatio = (width: number, height: number): string => {
    const ratio = width / height;
    const ratios = [
      { str: "1:1", val: 1 },
      { str: "3:2", val: 3/2 },
      { str: "3:4", val: 3/4 },
      { str: "4:3", val: 4/3 },
      { str: "9:16", val: 9/16 },
      { str: "16:9", val: 16/9 },
    ];
    
    // Add 3.1 specific ratios if needed, but these are the standard ones
    return ratios.reduce((prev, curr) => 
      Math.abs(curr.val - ratio) < Math.abs(prev.val - ratio) ? curr : prev
    ).str;
  };

  const handleClear = useCallback(() => {
    setSelectedImage(null);
    setMaskImage(null);
    setReferenceImage(null);
    setAdditionalRef1(null);
    setAdditionalRef2(null);
    setResultImage(null);
    setResultImages([]);
    setSelectedResultIndex(0);
    setResultText(null);
    setActualCost(null);
    setEstimatedCost(null);
    setPrompt("");
    setError(null);
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!selectedImage || !prompt) return;

    setIsGenerating(true);
    setActualCost(null); // Reset actual cost for new run
    setError(null);
    setResultImages([]); // Clear previous thumbnails immediately
    
    // Determine expected image count based on quality (matches logic in gemini.ts)
    const expectedImages = (quality === 'low' || quality === 'medium' || quality === 'hd') ? 1 : 2;
    setGenerationProgress({
      total: expectedImages,
      current: 0,
      startTime: Date.now()
    });

    try {
      let finalAspectRatio = aspectRatio;
      
      if (aspectRatio === 'original' && originalDimensions) {
        finalAspectRatio = getClosestAspectRatio(originalDimensions.width, originalDimensions.height);
      }

      const result = await generateStagedImage(
        selectedImage, 
        prompt, 
        finalAspectRatio, 
        quality, 
        mode,
        maskImage || undefined,
        referenceImage || undefined,
        additionalRef1 || undefined,
        additionalRef2 || undefined,
        wallThickness,
        windowHeight,
        model,
        "image/jpeg",
        (newImage) => {
          setResultImages(prev => {
            if (prev.includes(newImage)) return prev;
            return [...prev, newImage];
          });
          setResultImage(newImage);
          
          // Update progress
          setGenerationProgress(prev => prev ? { ...prev, current: prev.current + 1 } : null);
        }
      );

      // Ensure final sync
      if (result.images.length > 0) {
         setResultImages(result.images);
         // Only update resultImage if it's not in the new set (e.g. if we were viewing an old one, but we shouldn't be)
         // Actually, just ensure consistency.
         if (!result.images.includes(resultImage!)) {
            setResultImage(result.images[0]);
         }
      }
      
      setResultText(result.text || null);
      setActualCost(result.actualCost);

      // Update Project Stats
      setProjectStats(prev => ({
        totalInputTokens: prev.totalInputTokens + result.actualCost.inputTokens,
        totalOutputTokens: prev.totalOutputTokens + result.actualCost.outputTokens,
        totalCost: prev.totalCost + result.actualCost.totalCost,
        requestCount: prev.requestCount + 1
      }));

      // Add to history
      const newItem: HistoryItem = {
        id: Date.now().toString(),
        originalImage: selectedImage,
        resultImage: result.images[0], // Store primary result
        resultText: result.text,
        prompt: prompt,
        mode: mode,
        timestamp: Date.now(),
        cost: result.actualCost
      };
      setHistory(prev => [newItem, ...prev]);

    } catch (err: any) {
      const errorMessage = err.message || "Failed to generate image. Please try again.";
      setError(errorMessage);
      console.error(err);
    } finally {
      setIsGenerating(false);
      setGenerationProgress(null);
    }
  }, [selectedImage, prompt, aspectRatio, originalDimensions, quality, mode, maskImage, referenceImage, additionalRef1, additionalRef2, wallThickness, windowHeight, model]);

  const handleOpen3DEditor = useCallback(() => {
    setIsSceneEditorOpen(true);
  }, []);

  const restoreHistoryItem = (item: HistoryItem) => {
    setSelectedImage(item.originalImage);
    setResultImage(item.resultImage);
    setResultImages([item.resultImage]); // Restore as single option
    setSelectedResultIndex(0);
    setResultText(item.resultText || null);
    setPrompt(item.prompt);
    setMode(item.mode as any);
    setActualCost(item.cost); // Restore cost data
    // Reset other specific states that aren't stored in history
    setMaskImage(null);
    setReferenceImage(null);
    setAdditionalRef1(null);
    setAdditionalRef2(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-orange-500/30 selection:text-orange-200">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50 shadow-lg shadow-black/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
              <Armchair className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              Virtual<span className="text-orange-500">Stager</span> AI
            </span>
          </div>
          <div className="text-sm text-slate-400 font-medium">
            Powered by Gemini 2.5
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-sm font-bold text-slate-300 border border-slate-700">1</span>
                {mode === 'texture' ? 'Upload Material' : 
                 mode === 'floorplan' ? 'Upload Floorplan' : 
                 'Upload Room'}
              </h2>
              <UploadArea 
                onImageSelect={handleImageSelect} 
                selectedImage={selectedImage}
                onClear={handleClear}
                additionalRef1={additionalRef1}
                setAdditionalRef1={setAdditionalRef1}
                additionalRef2={additionalRef2}
                setAdditionalRef2={setAdditionalRef2}
                referenceImage={referenceImage}
                setReferenceImage={setReferenceImage}
                mode={mode}
              />
              
              {/* Mask Editor Trigger */}
              {selectedImage && mode === 'removal' && (
                <div className="mt-4">
                  <button
                    onClick={() => setIsMaskEditorOpen(true)}
                    className={`w-full py-3 px-4 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 font-medium transition-all ${
                      maskImage 
                        ? 'border-orange-500 bg-orange-950/30 text-orange-400' 
                        : 'border-slate-700 hover:border-slate-600 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <Eraser className="w-5 h-5" />
                    {maskImage ? 'Edit Removal Mask' : 'Select Areas to Remove'}
                  </button>
                  {maskImage && (
                    <p className="text-xs text-orange-400 mt-2 text-center">
                      ✓ Mask active. AI will focus on removing highlighted areas.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-sm font-bold text-slate-300 border border-slate-700">2</span>
                Design Style
              </h2>
              <Controls 
                prompt={prompt}
                setPrompt={setPrompt}
                aspectRatio={aspectRatio}
                setAspectRatio={setAspectRatio}
                quality={quality}
                setQuality={setQuality}
                model={model}
                setModel={setModel}
                mode={mode}
                setMode={setMode}
                referenceImage={referenceImage}
                setReferenceImage={setReferenceImage}
                wallThickness={wallThickness}
                setWallThickness={setWallThickness}
                windowHeight={windowHeight}
                setWindowHeight={setWindowHeight}
                onOpen3DEditor={handleOpen3DEditor}
                onGenerate={handleGenerate}
                isGenerating={isGenerating}
                isDisabled={!selectedImage || !prompt}
              />
            </div>

            {error && (
              <div className="p-4 bg-red-950/30 text-red-400 rounded-xl border border-red-900/50 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7">
            <div className="sticky top-24 space-y-4">
              {/* Cost Dashboard */}
              <CostDashboard 
                estimatedCost={estimatedCost} 
                actualCost={actualCost}
                projectStats={projectStats}
              />

               <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-sm font-bold text-slate-300 border border-slate-700">3</span>
                Result
              </h2>
              
              {resultImage ? (
                <div className="space-y-4">
                  <ResultViewer 
                    resultImage={resultImage} 
                    isGenerating={isGenerating && resultImages.length === 0} 
                    progress={generationProgress}
                  />
                  
                  {/* Result Options */}
                  {resultImages.length > 1 && (
                    <div className="flex gap-3 justify-center">
                      {resultImages.map((img, idx) => (
                        <button 
                          key={idx}
                          onClick={() => {
                            setSelectedResultIndex(idx);
                            setResultImage(img);
                          }}
                          className={`relative w-24 h-24 rounded-xl overflow-hidden border-2 transition-all ${
                            selectedResultIndex === idx 
                              ? 'border-orange-500 shadow-lg shadow-orange-500/20 scale-105' 
                              : 'border-slate-700 hover:border-slate-500 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img src={img} alt={`Option ${idx + 1}`} className="w-full h-full object-cover" />
                          <div className="absolute bottom-0 inset-x-0 bg-black/60 text-[10px] text-white text-center py-1 font-medium backdrop-blur-sm">
                            Option {idx + 1}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="aspect-[4/3] rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/50 flex flex-col items-center justify-center text-slate-500">
                  <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4 border border-slate-700">
                    <Sparkles className="w-8 h-8 text-slate-600" />
                  </div>
                  <p className="font-medium text-slate-400">Your staged room will appear here</p>
                  <p className="text-sm mt-1 text-slate-600">Upload an image and click generate to start</p>
                </div>
              )}

              {resultText && (
                <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 mt-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-orange-500" />
                    Analysis & Details
                  </h3>
                  <div className="prose prose-invert prose-sm max-w-none text-slate-300 whitespace-pre-wrap">
                    {resultText}
                  </div>
                </div>
              )}

              {/* History Section */}
              {history.length > 0 && (
                <div className="mt-8 pt-8 border-t border-slate-800">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <History className="w-5 h-5 text-orange-500" />
                    Generation History
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {history.map((item) => (
                      <button 
                        key={item.id} 
                        onClick={() => restoreHistoryItem(item)}
                        className="group relative aspect-video rounded-xl overflow-hidden border border-slate-800 hover:border-orange-500 transition-all text-left"
                      >
                        <img src={item.resultImage} alt="Result" className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-3">
                          <div className="flex items-center gap-1 text-[10px] text-orange-400 font-medium uppercase tracking-wider mb-0.5">
                            {item.mode === 'staging' && <Armchair className="w-3 h-3" />}
                            {item.mode === 'removal' && <Eraser className="w-3 h-3" />}
                            {item.mode}
                          </div>
                          <p className="text-xs text-slate-200 line-clamp-1 font-medium">{item.prompt}</p>
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1">
                            <Clock className="w-3 h-3" />
                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>

      {/* Mask Editor Modal */}
      {isMaskEditorOpen && selectedImage && (
        <MaskEditor 
          imageSrc={selectedImage}
          onSave={handleMaskSave}
          onClose={() => setIsMaskEditorOpen(false)}
        />
      )}

      {/* 3D Scene Editor Modal */}
      {isSceneEditorOpen && selectedImage && (
        <SceneEditor
          imageSrc={selectedImage}
          onSave={handleSceneSave}
          onClose={() => setIsSceneEditorOpen(false)}
        />
      )}
    </div>
  );
}
