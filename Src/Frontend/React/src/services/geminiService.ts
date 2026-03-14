import { apiClient } from './apiClient';

export interface NutritionAnalysisResponse {
  ingredientBreakdown: {
    name: string;
    quantity: string;
    unit: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
    notes: string;
  }[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  servingSize: string;
  benefits: string;
  warnings: string;
  suitableFor: string;
  recommendations: string;
  allergens: string[];
  dietTypes: string[];
}

export const analyzeRecipeNutrition = async (recipeId: number): Promise<NutritionAnalysisResponse> => {
  try {
    // ✅ apiClient.post trả về ApiResponse<T> = { status, data, message }
    const response = await apiClient.post<NutritionAnalysisResponse>(
      '/api/Groq/analyze-recipe-standard',
      { RecipeId: recipeId }
    );

    // ✅ Kiểm tra status
    if (response.status !== 200) {
      throw new Error(response.message || 'Không thể phân tích dinh dưỡng');
    }

    // ✅ Kiểm tra data
    if (!response.data) {
      throw new Error('Backend trả về dữ liệu trống');
    }

    // ✅ Return response.data (không phải response.data.data)
    return response.data;

  } catch (error: any) {
    throw new Error(error.message || 'Không thể phân tích dinh dưỡng');
  }
};