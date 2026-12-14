type EdgeRuntime = {
  env: {
    get: (name: string) => string | undefined;
  };
  serve: (handler: (request: Request) => Response | Promise<Response>) => void;
};

type ContactPayload = Record<string, unknown>;

const allowedOrigins = new Set([
  "https://sdproducoesdj.lovable.app",
  "http://localhost:8080",
  "http://127.0.0.1:8080"
]);

const runtime = (globalThis as typeof globalThis & { Deno?: EdgeRuntime }).Deno;

function isRecord(value: unknown): value is ContactPayload {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function corsHeaders(origin: string): HeadersInit {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function jsonResponse(origin: string, status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8"
    }
  });
}

export async function handleContactEmail(request: Request): Promise<Response> {
  const origin = request.headers.get("Origin") ?? "";
  if (!allowedOrigins.has(origin)) {
    return new Response("Origin not allowed", { status: 403 });
  }

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(origin) });
  }

  if (request.method !== "POST") {
    return jsonResponse(origin, 405, { error: "Método não permitido." });
  }

  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
    return jsonResponse(origin, 415, { error: "O pedido precisa estar em formato JSON." });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse(origin, 400, { error: "Não foi possível ler os dados do formulário." });
  }

  if (!isRecord(payload)) {
    return jsonResponse(origin, 400, { error: "Os dados do formulário são inválidos." });
  }

  if (text(payload.website)) {
    return jsonResponse(origin, 200, { ok: true });
  }

  const name = text(payload.name);
  const email = text(payload.email);
  const phone = text(payload.phone);
  const message = text(payload.message);

  if (!name || name.length > 100) {
    return jsonResponse(origin, 400, { error: "Informe um nome com até 100 caracteres." });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse(origin, 400, { error: "Informe um endereço de e-mail válido." });
  }
  if (phone.length > 30) {
    return jsonResponse(origin, 400, { error: "O celular pode ter no máximo 30 caracteres." });
  }
  if (!message || message.length > 2000) {
    return jsonResponse(origin, 400, { error: "Os detalhes do evento são obrigatórios e devem ter até 2000 caracteres." });
  }

  const apiKey = runtime?.env.get("RESEND_API_KEY");
  if (!apiKey) {
    return jsonResponse(origin, 503, {
      error: "O envio de e-mail ainda não está configurado. Adicione RESEND_API_KEY aos Secrets do Supabase."
    });
  }

  const from = runtime?.env.get("CONTACT_EMAIL_FROM") || "DJ Dario e DJ Slash <onboarding@resend.dev>";
  const to = runtime?.env.get("CONTACT_EMAIL_TO") || "starafonsorp@gmail.com";
  const safeName = name.replace(/[\r\n]/g, " ");
  const emailBody = [
    `Nome: ${name}`,
    `E-mail: ${email}`,
    phone ? `Celular: ${phone}` : "",
    "",
    "Detalhes do evento:",
    message
  ].filter((line) => line !== "").join("\n");

  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `Pedido de evento - ${safeName}`,
        text: emailBody
      }),
      signal: AbortSignal.timeout(10_000)
    });
  } catch (error) {
    console.error("Não foi possível contactar o provedor de e-mail.", error);
    return jsonResponse(origin, 502, { error: "Não foi possível contactar o provedor de e-mail. Tente novamente." });
  }

  if (!providerResponse.ok) {
    console.error("O provedor de e-mail recusou o pedido.", providerResponse.status, await providerResponse.text());
    return jsonResponse(origin, 502, {
      error: "O provedor recusou o envio. Confirme a chave e o endereço remetente configurados."
    });
  }

  return jsonResponse(origin, 200, { ok: true });
}

runtime?.serve(handleContactEmail);
