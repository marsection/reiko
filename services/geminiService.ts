
import { GoogleGenAI, Type, Part } from "@google/genai";

export interface ExtractedDay {
  date: string;
  mealOption: 'none' | 'breakfast' | 'lunch' | 'dinner' | 'breakfast_lunch' | 'breakfast_dinner' | 'lunch_dinner' | 'all';
  durationType: 'short' | 'long';
}

export const extractTripDetailsFromProgram = async (
  input: string | { data: string; mimeType: string }
): Promise<ExtractedDay[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const currentYear = new Date().getFullYear();
  
  const systemInstruction = `Bạn là một chuyên gia kiểm toán chi phí công tác.
  Nhiệm vụ: Phân tích lịch trình (agenda) để trích xuất ngày tháng, chế độ ăn uống và loại hình công tác phí (8-24h hoặc 24h++).

  QUY TẮC TÍNH TOÁN (QUAN TRỌNG):
  1. 8-24h (short): Áp dụng cho ngày di chuyển bắt đầu chuyến đi hoặc ngày kết thúc chuyến đi (có chuyến bay về, di chuyển về nhà). Ví dụ: Ngày đầu tiên đến nơi lúc chiều, hoặc ngày cuối cùng bay về.
  2. 24h++ (long): Áp dụng cho các ngày làm việc trọn vẹn ở giữa chuyến đi, tính từ 0h01 sáng đến 0h00 ngày hôm sau mà người đó vẫn đang ở nơi công tác (không có lịch về nhà).
  3. Định dạng ngày: YYYY-MM-DD. Nếu thiếu năm, mặc định là ${currentYear}.
  4. Chế độ ăn (mealOption): Xác định dựa trên các bữa ăn được ban tổ chức cung cấp (Ăn sáng, Ăn trưa, Ăn tối, Gala Dinner). Nếu tự túc ghi 'none'.
  
  Dấu hiệu nhận biết:
  - Nếu ngày đó có từ khóa "Bay đi", "Khởi hành", "Đến nơi", "Họp lúc 14h" (mà là ngày đầu): Chọn 'short'.
  - Nếu ngày đó có từ khóa "Làm việc cả ngày", "Nghỉ đêm tại...", hoặc là ngày nằm giữa 2 ngày khác: Chọn 'long'.
  - Nếu ngày đó có từ khóa "Bay về", "Kết thúc chương trình", "Di chuyển về Hà Nội/HCM": Chọn 'short'.

  Trả về duy nhất một mảng JSON các đối tượng.`;

  const inputPart: Part = typeof input === 'string' 
    ? { text: `Phân tích chương trình này: ${input}` }
    : { inlineData: input };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { 
        parts: [
          { text: systemInstruction },
          inputPart
        ] 
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING },
              mealOption: { 
                type: Type.STRING, 
                enum: ['none', 'breakfast', 'lunch', 'dinner', 'breakfast_lunch', 'breakfast_dinner', 'lunch_dinner', 'all']
              },
              durationType: {
                type: Type.STRING,
                enum: ['short', 'long'],
                description: "'short' cho 8-24h, 'long' cho 24h++"
              }
            },
            required: ["date", "mealOption", "durationType"]
          }
        }
      }
    });

    const text = response.text || '[]';
    const data = JSON.parse(text);
    return (Array.isArray(data) ? data : []).sort((a, b) => a.date.localeCompare(b.date));
  } catch (error) {
    console.error("AI Extraction failed:", error);
    return [];
  }
};
