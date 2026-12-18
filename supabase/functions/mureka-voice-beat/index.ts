// Supabase Edge Function: mureka-voice-beat
// Deploy with: supabase functions deploy mureka-voice-beat
// Set secret: supabase secrets set MUREKA_API_KEY=...
// Mureka key is server-side only. Never expose it in browser code.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

async function providerJson(response: Response) {
  const raw = await response.text();
  let data: any;
  try { data = raw ? JSON.parse(raw) : {}; }
  catch { data = { message: raw.slice(0, 500) }; }
  if (!response.ok) {
    const message = data?.error?.message || data?.message || data?.error || `Mureka request failed (${response.status})`;
    throw new Error(String(message));
  }
  return data;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const auth = req.headers.get("Authorization") || "";
    if (!auth.startsWith("Bearer ")) return json({ error: "Please sign in before generating audio." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const murekaKey = Deno.env.get("MUREKA_API_KEY");
    if (!supabaseUrl || !anonKey) return json({ error: "Supabase authentication is not configured for this function." }, 500);
    if (!murekaKey) return json({ error: "Mureka is not connected yet. The server secret MUREKA_API_KEY is missing." }, 503);

    // Verify the caller's access token with Supabase Auth before using the paid provider.
    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: auth },
    });
    if (!userResponse.ok) return json({ error: "Your login has expired. Please sign in again." }, 401);
    const user = await userResponse.json();
    if (!user?.id) return json({ error: "A valid artist account is required." }, 401);

    const contentType = req.headers.get("content-type") || "";
    let action = "generate";
    let taskId = "";
    let prompt = "";
    let file: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      action = String(form.get("action") || "generate");
      prompt = String(form.get("prompt") || "").trim().slice(0, 1024);
      const candidate = form.get("file");
      if (candidate instanceof File) file = candidate;
    } else {
      const body = await req.json();
      action = String(body?.action || "generate");
      taskId = String(body?.task_id || "").trim();
    }

    if (action === "status") {
      if (!/^[-_a-zA-Z0-9]{1,100}$/.test(taskId)) return json({ error: "A valid generation task ID is required." }, 400);
      const response = await fetch(`https://api.mureka.ai/v1/song/query/${encodeURIComponent(taskId)}`, {
        headers: { Authorization: `Bearer ${murekaKey}` },
      });
      return json(await providerJson(response));
    }

    if (action !== "generate") return json({ error: "Unsupported action." }, 400);
    if (!file) return json({ error: "Please upload an MP3 or M4A lead vocal." }, 400);
    if (file.size < 1 || file.size > 10 * 1024 * 1024) return json({ error: "The vocal must be smaller than 10 MB." }, 400);
    const type = (file.type || "").toLowerCase();
    const name = file.name.toLowerCase();
    const isMp3 = type === "audio/mpeg" || name.endsWith(".mp3");
    const isM4a = ["audio/mp4", "audio/x-m4a", "audio/m4a"].includes(type) || name.endsWith(".m4a");
    if (!isMp3 && !isM4a) return json({ error: "Mureka accepts MP3 or M4A files. Please convert your recording before uploading." }, 415);
    if (!prompt) return json({ error: "Please describe the instrumental style." }, 400);

    // Upload the artist's own vocal to Mureka as general-purpose audio.
    const uploadForm = new FormData();
    uploadForm.append("purpose", "audio");
    uploadForm.append("file", file, file.name || (isMp3 ? "lead-vocal.mp3" : "lead-vocal.m4a"));
    const uploadResponse = await fetch("https://api.mureka.ai/v1/files/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${murekaKey}` },
      body: uploadForm,
    });
    const uploaded = await providerJson(uploadResponse);
    if (!uploaded?.id) throw new Error("Mureka did not return an uploaded audio ID.");

    // Ask Mureka for an instrumental track only; the original lead vocal is not replaced.
    const generationResponse = await fetch("https://api.mureka.ai/v1/track/generate", {
      method: "POST",
      headers: { Authorization: `Bearer ${murekaKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        upload_audio_id: uploaded.id,
        generate_type: "Instrumental",
        prompt,
      }),
    });
    const task = await providerJson(generationResponse);
    if (!task?.id) throw new Error("Mureka did not return a generation task ID.");
    return json({ id: String(task.id), status: task.status || "preparing", user_id: user.id });
  } catch (error) {
    console.error("mureka-voice-beat:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected generation error." }, 500);
  }
});
