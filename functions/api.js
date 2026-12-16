// Nail'd it — Pages Function: /api
// بيوصل Apps Script من سيرفر كلاودفلير (server-to-server)، فمفيش CORS
// ومفيش داعي إن متصفح العميلة يوصل script.google.com خالص.
const APPS_SCRIPT = "https://script.google.com/macros/s/AKfycbwwzrUAI65cbludWFLPlVpj1kmukuVju-H1g9H5mlPCXHp3-lyZdlVYe4A2wAmTKs7W/exec";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};

async function proxy(request) {
  const url = new URL(request.url);
  const target = APPS_SCRIPT + url.search;
  let res;
  if (request.method === "POST") {
    const body = await request.text();
    res = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
      redirect: "follow"
    });
  } else {
    res = await fetch(target, { redirect: "follow" });
  }
  const text = await res.text();
  return new Response(text, {
    status: 200,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export const onRequestGet = ({ request }) => proxy(request);
export const onRequestPost = ({ request }) => proxy(request);
export const onRequestOptions = () => new Response(null, { status: 204, headers: CORS });
