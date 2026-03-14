# Tài Liệu Kỹ Thuật Hệ Thống AI - Cooking Community

Tài liệu này cung cấp cái nhìn toàn diện và chi tiết nhất về hệ thống AI được tích hợp trong dự án **Cooking Community**. Mục tiêu là tối ưu hóa trải nghiệm tìm kiếm và tạo công thức nấu ăn thông qua các công nghệ tiên tiến như Vector Search và mô hình ngôn ngữ lớn (LLM).

---

## 1. Kiến Trúc Tổng Quan (Architecture Overview)

Hệ thống sử dụng mô hình **Hybrid Search Architecture** (Kiến trúc tìm kiếm lai), kết hợp sức mạnh của:
1.  **Dense Retrieval (Tìm kiếm Vector)**: Sử dụng Supabase (pgvector) và Google Gemini Embeddings để tìm kiếm dựa trên ý nghĩa ngữ nghĩa (Semantic Search).
2.  **Generative Reasoning (Suy luận AI)**: Sử dụng Groq (Llama 3 / Mixtral) để hiểu sâu ý định người dùng, lọc kết quả, và phân tích dinh dưỡng.

### Sơ Đồ Component (Class Diagram Logic)

```mermaid
classDiagram
    class VectorSearchService {
        +SyncAllRecipesAsync()
        +SmartSearchRecipesAsync(query)
        -SearchSimilarRecipesAsync(query)
    }
    class GroqService {
        +FilterAndRankRecipesAsync(query, candidates)
        +AnalyzeRecipeWithStandardResponseAsync(title, ingr, instr)
    }
    class GeminiService {
        +GetEmbeddingAsync(text)
    }
    class SupabaseClient {
        +Rpc("match_recipes")
        +Upsert(embedding)
    }
    class RecipeEmbedding {
        +int RecipeId
        +string Title
        +float[] Embedding
    }

    VectorSearchService --> GeminiService : 1. Get Query Embedding
    VectorSearchService --> SupabaseClient : 2. Find Similar Vectors
    VectorSearchService --> GroqService : 3. Rerank & Reason Results
    SupabaseClient ..> RecipeEmbedding : Stores
```

---

## 2. Chi Tiết Các Class & Service

### A. Core Services (Lớp Dịch Vụ Chính)

#### 1. `VectorSearchService.cs`
**Vai trò**: "Nhạc trưởng" (Orchestrator). Điều phối toàn bộ quy trình tìm kiếm và đồng bộ dữ liệu.
*   **Phụ trách**: Sync dữ liệu từ SQL sang Vector DB và thực hiện quy trình tìm kiếm 2 giai đoạn.
*   **Các hàm chính**:
    *   `SyncAllRecipesAsync()`: Duyệt qua toàn bộ công thức trong SQL Server, tạo text ngữ cảnh (bao gồm tên, nguyên liệu, tag...), gọi Gemini lấy vector, và lưu vào Supabase.
    *   `SyncRecipeAsync(int id)`: Đồng bộ 1 công thức cụ thể (dùng khi User tạo/sửa recipe).
    *   `SearchSimilarRecipesAsync(query)`: Gọi hàm RPC `match_recipes` từ Supabase để tìm các Vector gần giống nhất.
    *   `SmartSearchRecipesAsync(query)`: Quy trình Search hoàn chỉnh: **Lấy Top 30 (Supabase) -> Lấy chi tiết (SQL) -> Lọc lại (Groq AI)**.

#### 2. `GroqService.cs`
**Vai trò**: "Bộ não" (Reasoning Engine). Xử lý các tác vụ đòi hỏi suy luận logic.
*   **Công nghệ**: Gọi API Groq (tốc độ cực nhanh cho các mô hình Llama 3/Mixtral).
*   **Các hàm chính**:
    *   `FilterAndRankRecipesAsync(query, candidates)`: Nhận vào danh sách ứng viên từ bước tìm kiếm Vector. AI sẽ đọc query và danh sách này để loại bỏ các kết quả sai (false positive) và xếp hạng lại thứ tự ưu tiên.
    *   `AnalyzeRecipeWithStandardResponseAsync(...)`: Tính toán Nutrition (Calo, Protein...) tự động dựa trên nguyên liệu đầu vào. Trả về JSON chuẩn để Frontend hiển thị bảng dinh dưỡng.

#### 3. `GeminiService.cs`
**Vai trò**: "Người phiên dịch" (Embedder). Chuyển đổi văn bản thành con số.
*   **Phụ trách**: Gọi Google Gemini API (`text-embedding-004`).
*   **Hàm chính**:
    *   `GetEmbeddingAsync(string text)`: Biến đổi chuỗi văn bản bất kỳ thành mảng `float[]` (Dimension tùy thuộc model, thường là 768).

### B. Models & DTOs (Cấu Trúc Dữ Liệu)

#### 1. `RecipeEmbedding.cs` (Model)
Ánh xạ trực tiếp với bảng `recipe_embeddings` trên Supabase PostgreSQL.
```csharp
[Table("recipe_embeddings")]
public class RecipeEmbedding : BaseModel
{
    [PrimaryKey("recipe_id")]
    public int RecipeId { get; set; }
    public string? Title { get; set; }     // Dữ liệu text để reference nhanh
    public string? Ingredients { get; set; }
    public string? Instructions { get; set; }
    [Column("embedding")]
    public float[] Embedding { get; set; } // Vector dữ liệu
}
```

#### 2. `NutritionAnalysisResponse.cs` (DTO)
Cấu trúc JSON trả về từ Groq khi phân tích dinh dưỡng.
*   Chứa thông tin chi tiết: `Calories`, `Protein`, `Carbs`, `Fat`, `ServingSize`...
*   Chứa danh sách `IngredientBreakdown`: Phân tích chi tiết từng nguyên liệu.

#### 3. `RecipeListResponseDto.cs` (DTO)
Cấu trúc trả về cho Frontend khi gọi API Search.
*   Chứa danh sách `RecipeSummaryDto`.
*   Thông tin phân trang (`TotalPages`, `TotalCount`).

### C. API Layer (Controller)

#### 1. `SearchController.cs`
**Endpoint**: `/api/search`
*   `POST /sync`: Kích hoạt quá trình đồng bộ dữ liệu từ SQL sang Vector DB.
*   `GET /smart-search?query=...`: API tìm kiếm chính. Nhận query từ user, gọi `VectorSearchService` để trả về kết quả đã được AI xử lý.

#### 2. `GroqController.cs`
**Endpoint**: `/api/groq`
*   `POST /analyze-recipe-standard`: API phân tích dinh dưỡng. Frontend gửi ID công thức, Controller lấy thông tin chi tiết từ DB và gọi `GroqService` để tính toán.
*   `GET /test-connection`: Kiểm tra kết nối tới Groq API.

#### 3. `GeminiController.cs`
**Endpoint**: `/api/gemini`
*   Chủ yếu dùng cho mục đích Testing và Debugging (kiểm tra key, liệt kê model).

---

## 3. Luồng Hoạt Động Chi Tiết (Detailed Workflows)

### Quy Trình 1: "Smart Search" (Tìm kiếm Thông Minh)
Khi người dùng gõ: *"Món ăn sáng không dầu mỡ"*

1.  **Backend API** nhận request, gọi `VectorSearchService.SmartSearchRecipesAsync("Món ăn sáng không dầu mỡ")`.
2.  **Embedding**: `GeminiService` chuyển phrase đó thành vector `[0.12, -0.45, 0.88...]`.
3.  **Vector Search**: Gửi vector này đến Supabase. Supabase dùng thuật toán Cosine Similarity để tìm 30 công thức có vector "gần" nhất.
    *   *Kết quả thô*: Có thể bao gồm cả món "Gà rán" (vì có chữ ăn sáng) hoặc "Salad" (không dầu mỡ).
4.  **Enrichment**: Lấy thông tin chi tiết của 30 ID này từ SQL Server.
5.  **AI Reranking (Groq)**: Backend gửi danh sách 30 món + Query gốc cho Groq AI:
    *   *Prompt*: "Người dùng muốn món không dầu mỡ. Hãy lọc danh sách này. Gà rán có dầu mỡ -> Loại bỏ. Salad -> Giữ lại."
6.  **Kết quả cuối**: Trả về cho người dùng danh sách đã được làm sạch và sắp xếp hợp lý.

### Quy Trình 2: "Auto Nutrition" (Tự động tính dinh dưỡng)
Khi người dùng tạo công thức mới và nhấn "Phân tích dinh dưỡng":

1.  Frontend gửi Tên món + Nguyên liệu + Cách làm về Server.
2.  Server gọi `GroqService.AnalyzeRecipeWithStandardResponseAsync`.
3.  Groq đóng vai chuyên gia dinh dưỡng, tra cứu cơ sở dữ liệu nội tại (USDA knowledge base) để ước tính calo.
4.  Kết quả trả về JSON, Backend lưu vào database và trả về Frontend hiển thị ngay lập tức.

---

## 4. Cấu Hình Cần Thiết (Configuration)

Để hệ thống chạy, `appsettings.json` cần các key sau:

```json
{
  "Gemini": {
    "ApiKey": "AIzaSy..." // Key từ Google AI Studio
  },
  "Groq": {
    "ApiKey": "gsk_..."   // Key từ Groq Console
  },
  "Supabase": {
    "Url": "https://xyz.supabase.co",
    "Key": "eyJhb..."     // Service Role Key (để có quyền ghi vào bảng embeddings)
  }
}
```

## 5. Các Vấn Đề Thường Gặp & Cách Xử Lý

*   **Lỗi "AI Service Error"**: Thường do hết quota API (Gemini/Groq) hoặc mạng chập chờn. Hệ thống đã có `try-catch` trong Services để throw `AppException` với mã lỗi cụ thể.
*   **Tìm kiếm không ra kết quả**: Kiểm tra xem công thức đã được đồng bộ chưa (bảng `recipe_embeddings` có dữ liệu không). Nếu chưa, cần chạy API Sync.
*   **Kết quả không liên quan**: Điều chỉnh Prompt trong `GroqService` để AI khắt khe hơn trong việc lọc.
