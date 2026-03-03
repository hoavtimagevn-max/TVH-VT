export interface CostMetrics {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

export interface ProjectStats {
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCost: number;
  requestCount: number;
}

export const PRICING = {
  INPUT_PER_1M: 0.30,
  OUTPUT_PER_1M: 2.50,
};

export const calculateCost = (inputTokens: number, outputTokens: number): CostMetrics => {
  const inputCost = (inputTokens / 1000000) * PRICING.INPUT_PER_1M;
  const outputCost = (outputTokens / 1000000) * PRICING.OUTPUT_PER_1M;
  
  return {
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost
  };
};

export const estimateTokens = (
  prompt: string, 
  imageCount: number = 1, 
  outputCount: number = 1
): { input: number, output: number } => {
  // Rough estimation logic
  // Text: ~4 chars per token
  const textTokens = Math.ceil(prompt.length / 4);
  
  // Image Input: Gemini standard is often ~258 tokens per image
  const imageInputTokens = imageCount * 258;
  
  const estimatedInput = textTokens + imageInputTokens;
  
  // Output Estimation:
  // We don't know exactly, but let's assume ~1024 tokens per image generation/text response for safety
  const estimatedOutput = outputCount * 1024; 

  return { input: estimatedInput, output: estimatedOutput };
};
