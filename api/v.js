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
      valid: false,
      success: false,
      reason: "method_not_allowed"
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const hwid = body.hwid ?? body.device_id;
    if (typeof body.key !== "string" || typeof hwid !== "string") {
      return res.status(400).json({
        valid: false,
        success: false,
        reason: "missing_key_or_device_id"
      });
    }

    const upstream = await fetch(CLOUDFLARE_VALIDATE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      body: JSON.stringify({
        project_id: PROJECT_ID,
        key: body.key,
        device_id: hwid
      })
    });

    const raw = await upstream.text();
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      return res.status(502).json({
        valid: false,
        success: false,
        reason: "invalid_upstream_response"
      });
    }

    if (upstream.ok && result.valid === true) {
      return res.status(200).json({ valid: true, success: true });
    }

    return res.status(upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502).json({
      valid: false,
      success: false,
      reason: result.error || "license_validation_failed"
    });
  } catch (error) {
    console.error("Satanabe API error:", error);
    return res.status(502).json({
      valid: false,
      success: false,
      reason: "upstream_unavailable"
    });
  }
}
