export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  let body = {};
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "JSON inválido" }) };
  }

  const cleanCode = String(body.code || "").trim().toUpperCase();
  const cleanPhone = String(body.phone || "").trim();

  if (!cleanCode) {
    return { statusCode: 400, body: JSON.stringify({ error: "Código requerido" }) };
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return { statusCode: 500, body: JSON.stringify({ error: "Faltan variables de entorno" }) };
  }

  const url = `${supabaseUrl}/rest/v1/activation_codes?code=eq.${encodeURIComponent(cleanCode)}&used=eq.false`;

  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      used: true,
      phone: cleanPhone || null,
      used_at: new Date().toISOString(),
    }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    return { statusCode: 500, body: JSON.stringify({ error: "Error consultando base de datos" }) };
  }

  if (!Array.isArray(data) || data.length === 0) {
    return {
      statusCode: 409,
      body: JSON.stringify({ error: "Código inválido o ya utilizado" }),
    };
  }

  return {
    statusCode: 200,
    body: JSON.stringify({ ok: true, code: cleanCode }),
  };
}
