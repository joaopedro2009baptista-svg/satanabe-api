const CLOUDFLARE_VALIDATE_URL =
  "https://api.espanca-wtf.workers.dev/v1/license/validate";
const PROJECT_ID = "8-ball-espanca";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, apikey, Authorization"
  );
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method !== "POST") {
    return res.status(405).json({
      status: "error",
      success: false,
      valid: false,
      message: "Method not allowed"
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    if (typeof body.key !== "string" || typeof body.hwid !== "string") {
      return res.status(400).json({
        status: "error",
        success: false,
        valid: false,
        message: "Missing key or hwid"
      });
    }

    const upstream = await fetch(CLOUDFLARE_VALIDATE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      body: JSON.stringify({
        project_id: PROJECT_ID,
        key: body.key,
        device_id: body.hwid
      })
    });

    const raw = await upstream.text();
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      return res.status(502).json({
        status: "error",
        success: false,
        valid: false,
        message: "Invalid validation response"
      });
    }

    if (upstream.ok && result.valid === true) {
      return res.status(200).json({
        status: "success",
        success: true,
        valid: true
      });
    }

    const denied = upstream.status >= 400 && upstream.status < 500;
    return res.status(denied ? upstream.status : 502).json({
      status: "error",
      success: false,
      valid: false,
      message: result.error || "License validation failed"
    });
  } catch (error) {
    console.error("Satanabe API:", error);
    return res.status(502).json({
      status: "error",
      success: false,
      valid: false,
      message: "Server connection failed"
    });
  }
}
