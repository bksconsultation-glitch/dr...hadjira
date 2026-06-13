import { NextRequest } from "next/server";

/**
 * يتحقق من صحة مفتاح API المرسل من وكيل الذكاء الاصطناعي (n8n)
 * يجب إرسال المفتاح في الترويسة: X-API-Key
 */
export function verifyApiKey(req: NextRequest): boolean {
  const provided = req.headers.get("x-api-key");
  const expected = process.env.AGENT_API_KEY;

  if (!expected) {
    // إذا لم يتم ضبط مفتاح، نرفض الطلبات الخارجية لأمان أكبر
    return false;
  }

  return provided === expected;
}

export function unauthorizedResponse() {
  return Response.json(
    { success: false, error: "مفتاح API غير صحيح أو مفقود (X-API-Key)" },
    { status: 401 }
  );
}
