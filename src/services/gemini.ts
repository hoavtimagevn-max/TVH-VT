import { GoogleGenAI } from "@google/genai";
import { CostMetrics, calculateCost, estimateTokens } from "../utils/cost";

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export interface GenerationResult {
  images: string[];
  text?: string;
  estimatedCost: CostMetrics;
  actualCost: CostMetrics;
}

async function resizeImage(base64: string, maxDim: number, quality: number = 0.7, fastMode: boolean = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      let width = img.width;
      let height = img.height;
      
      if (width > height) {
        if (width > maxDim) {
          height *= maxDim / width;
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width *= maxDim / height;
          height = maxDim;
        }
      }
      
      // Optimization: Use OffscreenCanvas if available to avoid main thread blocking
      if (typeof OffscreenCanvas !== 'undefined') {
        try {
          const canvas = new OffscreenCanvas(width, height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = !fastMode;
            ctx.imageSmoothingQuality = fastMode ? 'low' : 'high';
            ctx.drawImage(img, 0, 0, width, height);
            
            const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
            reader.readAsDataURL(blob);
            return;
          }
        } catch (e) {
          console.warn("OffscreenCanvas failed, falling back to DOM Canvas", e);
        }
      }

      // Fallback to DOM Canvas
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = !fastMode;
        ctx.imageSmoothingQuality = fastMode ? 'low' : 'high';
        ctx.drawImage(img, 0, 0, width, height);
      }
      
      // Optimization: Use toBlob (async) instead of toDataURL (sync) to unblock main thread
      canvas.toBlob((blob) => {
        if (blob) {
          const reader = new FileReader();
          reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(blob);
        } else {
          reject(new Error("Canvas toBlob failed"));
        }
      }, 'image/jpeg', quality);
    };
    img.onerror = reject;
    img.src = base64;
  });
}

export async function generateStagedImage(
  base64Image: string,
  prompt: string,
  aspectRatio: string = "4:3",
  quality: 'low' | 'medium' | 'high' | 'ultra' | 'match_input' | 'hd' | 'fhd' | '6k' = 'low',
  mode: 'staging' | 'removal' | 'floorplan' | 'renovation' | 'texture' = 'staging',
  maskImage?: string,
  referenceImage?: string,
  additionalRef1?: string,
  additionalRef2?: string,
  wallThickness?: number,
  windowHeight?: number,
  selectedModel: string = "gemini-2.5-flash-image",
  mimeType: string = "image/jpeg",
  onIntermediateResult?: (image: string) => void
): Promise<GenerationResult> {
  try {
    let model = selectedModel;
    let imageSize: string | undefined = undefined;
    let apiKey = process.env.GEMINI_API_KEY;

    // Optimization: Resize input image based on quality level
    // Even for 4K output, the model only needs a clear reference, not a 4K input.
    // Reducing input size significantly speeds up the request.
    let finalBase64: string;
    let inputResizeDim = 1024; // Default
    let inputJpegQuality = 0.75;
    let useFastResize = false;

    if (quality === 'low') {
      inputResizeDim = 512;
      inputJpegQuality = 0.6;
      useFastResize = true;
    } else if (quality === 'medium' || quality === 'hd') {
      inputResizeDim = 768;
      inputJpegQuality = 0.7;
      useFastResize = true;
    } else if (quality === 'high' || quality === 'fhd') {
      inputResizeDim = 1024;
      inputJpegQuality = 0.8;
    } else {
      inputResizeDim = 1536; // Max input for Ultra/6K
      inputJpegQuality = 0.85;
    }

    finalBase64 = await resizeImage(base64Image, inputResizeDim, inputJpegQuality, useFastResize);

    // Handle high quality models logic override if specific quality is requested
    if (quality !== 'low') {
      // Only upgrade to Pro if needed for high resolution
      if (model === "gemini-2.5-flash-image" && (quality === 'high' || quality === 'ultra' || quality === '6k')) {
         model = "gemini-3-pro-image-preview";
      }
      
      if (quality === 'medium') imageSize = '1K';
      else if (quality === 'hd') imageSize = '1K';
      else if (quality === 'high') imageSize = '2K';
      else if (quality === 'fhd') imageSize = '2K';
      else if (quality === 'ultra') imageSize = '4K';
      else if (quality === '6k') imageSize = '4K'; 
      else if (quality === 'match_input') {
        const img = new Image();
        img.src = base64Image;
        await new Promise((resolve) => { img.onload = resolve; });
        const maxDim = Math.max(img.width, img.height);
        
        if (maxDim <= 1280) imageSize = '1K';
        else if (maxDim <= 2560) imageSize = '2K';
        else imageSize = '4K';
      }
      
      // Only require user API key for paid models
      const paidModels = ['gemini-3-pro-image-preview', 'gemini-3.1-flash-image-preview'];
      if (paidModels.includes(model)) {
        if (window.aistudio) {
          const hasKey = await window.aistudio.hasSelectedApiKey();
          if (!hasKey) {
            await window.aistudio.openSelectKey();
          }
        }
        apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
      }
    }

    const ai = new GoogleGenAI({ apiKey });

    let systemPrompt = "";
    const parts: any[] = [];
    let inputImageCount = 1;

    if (mode === 'staging') {
      systemPrompt = `Virtual stage this room. ${prompt}. 
            
            Spatial Instructions:
            1. Analyze the input image's aspect ratio and perspective carefully.
            2. Place furniture and decor that is perfectly scaled to the room's dimensions.
            3. Maintain the original perspective, lighting, and structural elements (walls, windows, floor) of the room.
            4. Ensure all added objects respect the vanishing points and floor plane of the original image.
            5. Ensure shadows and reflections are realistic and consistent with the existing light sources.
            6. Output a high-quality photorealistic image that looks like a real photograph.`;
      
      if (referenceImage) {
        const cleanRef = referenceImage.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        systemPrompt += `\n\nIMPORTANT: Use the furniture style, color palette, and vibe from the provided Reference Style Image.`;
        
        parts.push({ text: systemPrompt });
        parts.push({ inlineData: { data: finalBase64, mimeType: mimeType } });
        parts.push({ inlineData: { data: cleanRef, mimeType: "image/jpeg" } });
        inputImageCount++;
      } else {
        parts.push({ text: systemPrompt });
        parts.push({ inlineData: { data: finalBase64, mimeType: mimeType } });
      }

      if (additionalRef1) {
        const cleanRef1 = additionalRef1.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        systemPrompt += `\n\nALSO IMPORTANT: Include furniture that looks exactly like the item in Reference Item 1.`;
        parts.push({ inlineData: { data: cleanRef1, mimeType: "image/jpeg" } });
        inputImageCount++;
      }
      if (additionalRef2) {
        const cleanRef2 = additionalRef2.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        systemPrompt += `\n\nALSO IMPORTANT: Include furniture that looks exactly like the item in Reference Item 2.`;
        parts.push({ inlineData: { data: cleanRef2, mimeType: "image/jpeg" } });
        inputImageCount++;
      }

    } else if (mode === 'renovation') {
      systemPrompt = `Renovate this room. ${prompt}.
            
            Spatial Instructions:
            1. Analyze the input image's aspect ratio and perspective carefully.
            2. Completely remodel the room's surfaces (floors, walls, ceiling) while maintaining the exact structural proportions.
            3. Replace existing furniture with new furniture perfectly scaled to the space.
            4. Change structural elements like windows, doors, or cabinetry if requested, ensuring they align with the room's perspective.
            5. Maintain the general room layout and vanishing points.
            6. Ensure lighting and shadows are consistent with the new design and original architecture.
            7. Output a high-quality photorealistic image of the renovated space.`;

      if (referenceImage) {
        const cleanRef = referenceImage.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        systemPrompt += `\n\nIMPORTANT: Use the materials, colors, and design style from the provided Reference Style Image.`;
        
        parts.push({ text: systemPrompt });
        parts.push({ inlineData: { data: finalBase64, mimeType: mimeType } });
        parts.push({ inlineData: { data: cleanRef, mimeType: "image/jpeg" } });
        inputImageCount++;
      } else {
        parts.push({ text: systemPrompt });
        parts.push({ inlineData: { data: finalBase64, mimeType: mimeType } });
      }

      if (additionalRef1) {
        const cleanRef1 = additionalRef1.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        systemPrompt += `\n\nALSO IMPORTANT: Incorporate the specific material or furniture piece shown in Reference Item 1.`;
        parts.push({ inlineData: { data: cleanRef1, mimeType: "image/jpeg" } });
        inputImageCount++;
      }
      if (additionalRef2) {
        const cleanRef2 = additionalRef2.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        systemPrompt += `\n\nALSO IMPORTANT: Incorporate the specific material or furniture piece shown in Reference Item 2.`;
        parts.push({ inlineData: { data: cleanRef2, mimeType: "image/jpeg" } });
        inputImageCount++;
      }

    } else if (mode === 'floorplan') {
      systemPrompt = `Vai trò: Bạn là chuyên gia BIM/kiến trúc + 3D visualization.
Nhiệm vụ: Dựng mô hình 3D thực tế từ mặt bằng 2D được cung cấp (ảnh/PDF), ưu tiên độ chính xác hình học và bố cục.
Bạn là kiến trúc sư + chuyên gia dựng mô hình 3D (Revit/SketchUp/Blender). Hãy chuyển mặt bằng 2D tôi cung cấp thành mô hình 3D thực tế với tiêu chí bám sát 100%: đúng kích thước, đúng vị trí tường/cửa/cửa sổ/cột, đúng phân khu công năng.

1) Đọc mặt bằng & chuẩn hóa tỉ lệ
Nếu mặt bằng có ghi kích thước: dùng đúng số đo đó làm chuẩn.
Nếu không có kích thước: suy ra tỉ lệ dựa trên kích thước cửa tiêu chuẩn (cửa đi ~800–900mm, cửa chính ~1000–1200mm) và trình bày rõ giả định.
Không tự thay đổi tỷ lệ hoặc “nắn” bố cục cho đẹp.

2) Dựng hình học chính xác
Dựng tường theo đúng bề dày thể hiện.
**QUAN TRỌNG: Sử dụng độ dày tường là ${wallThickness || 200}mm cho tường bao và tường ngăn chính.**
Tạo đúng vị trí & chiều mở cửa đi, cửa sổ; đúng số lượng ô cửa.
**QUAN TRỌNG: Đặt cao độ bậu cửa sổ (sill height) là ${windowHeight || 900}mm.**
Nếu có cầu thang: dựng đúng số bậc/chiều rộng/chiếu nghỉ theo ký hiệu; nếu thiếu dữ liệu, đưa 2 phương án hợp lý và nêu khác nhau.

3) Xuất kết quả theo 2 mức
Mức A (Shell): chỉ tường, sàn, trần, cửa/cửa sổ, cột, cầu thang.
Mức B (Realistic): thêm vật liệu PBR và ánh sáng để ra cảm giác thực tế (nhưng không thay đổi bố cục).

4) Quy chuẩn 3D thực tế
Chiều cao trần mặc định: 2.8–3.2m (nếu mặt bằng không ghi, chọn 3.0m và ghi rõ).
Độ dày sàn: 120–150mm (ghi rõ).
Tạo mặt phẳng sàn đúng cao độ, trần phẳng; chỉ tạo phào/đèn nếu bản vẽ có chỉ định.

5) Output phải có
(i) Danh sách “đã nhận diện” từ mặt bằng: phòng, cửa, cửa sổ, tường, cột, kích thước chính.
(ii) Bảng giả định (nếu thiếu dữ liệu).
(iii) Mô tả mô hình 3D: kích thước tổng thể, chiều cao, vật liệu đề xuất.
(iv) Gợi ý prompt để render ảnh 3D photoreal (camera, lens, ánh sáng).

Ràng buộc quan trọng
Không tự thêm phòng, không đổi vị trí tường/cửa.
Không “tối ưu công năng” trừ khi tôi yêu cầu.
Nếu có điểm mơ hồ, hãy liệt kê câu hỏi ngắn gọn và vẫn dựng bản nháp theo giả định hợp lý.
Tránh: tự sáng tạo layout, đổi tỷ lệ, thêm cửa sổ/cửa đi không có, làm rộng phòng cho đẹp, đổi vị trí thang, thay đổi độ dày tường không nêu lý do, phong cách hóa quá mức.
Render mô hình 3D từ mặt bằng trên theo phong cách photoreal chất lượng cao. Sử dụng vật liệu PBR chân thực (Physically Based Rendering) và ánh sáng tự nhiên thực tế (HDRI soft daylight, Global Illumination). Đảm bảo độ chính xác hình học tuyệt đối và tuân thủ đúng kích thước đầu vào. Camera: sử dụng tiêu cự 24–28mm cho góc nhìn tổng thể, 35–50mm cho góc phối cảnh phòng. Giữ các đường thẳng đứng luôn thẳng (2-point perspective/vertical correction). Tránh biến dạng không mong muốn. Hình ảnh sắc nét, chi tiết, không bị nhiễu hạt.

**QUAN TRỌNG: Không thay đổi bố cục giữa các hình ảnh. Giữ hình học nhất quán trên cả các góc nhìn.**

${prompt}`;

      parts.push({ text: systemPrompt });
      parts.push({ inlineData: { data: finalBase64, mimeType: mimeType } });

    } else if (mode === 'texture') {
      systemPrompt = `Generate a high-quality PBR material texture set. ${prompt}.
            
            Instructions:
            1. Analyze the surface texture, material, and pattern in the provided source image.
            2. Generate a seamless, tileable Diffuse (Color) map of this texture.
            3. Generate a corresponding Bump (Height) map in grayscale.
            4. Output a composite image with the Diffuse map on the LEFT and the Bump map on the RIGHT.
            5. Ensure the texture is high-resolution, sharp, and evenly lit (flat lay).`;

      const sourceImage = referenceImage ? referenceImage.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "") : finalBase64;
      
      parts.push({ text: systemPrompt });
      parts.push({ inlineData: { data: sourceImage, mimeType: referenceImage ? "image/jpeg" : mimeType } });

    } else {
      // Removal Mode
      if (maskImage) {
        const cleanMask = maskImage.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        
        systemPrompt = `Remove objects from the image based on the provided mask. ${prompt}.
        
        Instructions:
        1. The first image is the original room.
        2. The second image is a black and white mask. The WHITE areas in the mask indicate exactly what to remove.
        3. Remove the objects covered by the white mask areas.
        4. Inpaint the empty areas to match the background (floor, wall) seamlessly.
        5. Keep everything else in the image exactly the same.
        6. Output a high-quality photorealistic image.`;

        parts.push({ text: systemPrompt });
        parts.push({ inlineData: { data: finalBase64, mimeType: mimeType } });
        parts.push({ inlineData: { data: cleanMask, mimeType: "image/png" } });
        inputImageCount++;
      } else {
        systemPrompt = `Completely remove all furniture and decor from this room to create a clean, empty space. ${prompt}.
        
        Strict Instructions:
        1. **Remove All Items:** Eliminate tables, chairs, sofas, cabinets, shelves, lamps, rugs, curtains, and all decorative objects.
        2. **Preserve Architecture:** Keep walls, ceilings, floors, windows, doors, and natural lighting systems strictly intact. Do not modify the room's structure.
        3. **Seamless Reconstruction:** Inpaint the floor and walls behind removed objects naturally. Ensure textures (wood grain, tile patterns) and perspective lines align perfectly.
        4. **No Artifacts:** The result must be completely clean with no traces of editing, no ghosting, no wall distortion, and no floor deformation.
        5. **Lighting & Quality:** Maintain the original natural lighting and shadows. The output must be photorealistic, sharp, and high resolution.
        6. **Constraints:** Do NOT add any new objects. Do NOT blur the image. Do NOT distort the perspective. Do NOT leave abnormal shadows.
        
        The final image should look like a pristine, empty real estate listing of the exact same room.`;

        parts.push({ text: systemPrompt });
        parts.push({ inlineData: { data: finalBase64, mimeType: mimeType } });
      }
    }

    const generateWithParts = async (customParts: any[]) => {
      // imageSize is only supported by gemini-3-pro-image-preview and gemini-3.1-flash-image-preview
      const supportsImageSize = model.includes('gemini-3');
      
      return await ai.models.generateContent({
        model: model,
        contents: { parts: customParts },
        config: {
          imageConfig: {
            ...(aspectRatio !== 'original' ? { aspectRatio } : {}),
            ...(imageSize && supportsImageSize ? { imageSize } : {}),
          },
        },
      });
    };

    let requests: Promise<any>[];
    let actualRequestCount = 0;

    // Optimization: Only generate 1 image for 'low', 'medium', 'hd' to maximize speed
    // Higher qualities (2K+) will generate 2 variations
    actualRequestCount = (quality === 'low' || quality === 'medium' || quality === 'hd') ? 1 : 2;
    
    requests = Array(actualRequestCount).fill(null).map(async (_, index) => {
      // Small stagger for parallel requests to avoid instant rate limiting if any
      if (index > 0) await new Promise(r => setTimeout(r, 100 * index));
      
      try {
        const response = await generateWithParts(parts);
        
        if (onIntermediateResult) {
          for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
              // Execute callback in next tick to avoid blocking
              setTimeout(() => {
                onIntermediateResult(`data:image/png;base64,${part.inlineData.data}`);
              }, 0);
              break;
            }
          }
        }
        return response;
      } catch (err) {
        console.error(`Request ${index + 1} failed:`, err);
        return null; // Return null for failed requests so Promise.all doesn't fail entirely
      }
    });
    
    // Calculate Estimation
    const estimation = estimateTokens(systemPrompt, inputImageCount, 1);
    const estimatedCost = calculateCost(estimation.input * actualRequestCount, estimation.output * actualRequestCount);

    const responses = (await Promise.all(requests)).filter(r => r !== null);
    
    if (responses.length === 0) {
      throw new Error("All generation requests failed.");
    }
    
    const images: string[] = [];
    let text: string | undefined;
    let actualInputTokens = 0;
    let actualOutputTokens = 0;

    for (const response of responses) {
      if (response.usageMetadata) {
        actualInputTokens += response.usageMetadata.promptTokenCount || 0;
        actualOutputTokens += response.usageMetadata.candidatesTokenCount || 0;
      }

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          images.push(`data:image/png;base64,${part.inlineData.data}`);
        } else if (part.text && !text) {
          text = part.text;
        }
      }
    }

    if (images.length === 0) {
      throw new Error("No image generated in the response.");
    }

    const actualCost = calculateCost(actualInputTokens, actualOutputTokens);

    return { 
      images, 
      text,
      estimatedCost,
      actualCost
    };
  } catch (error) {
    console.error("Error generating staged image:", error);
    throw error;
  }
}
