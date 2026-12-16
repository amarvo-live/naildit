const APPS_SCRIPT = "https://script.google.com/macros/s/AKfycbwwzrUAI65cbludWFLPlVpj1kmukuVju-H1g9H5mlPCXHp3-lyZdlVYe4A2wAmTKs7W/exec";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    const url = new URL(request.url);
    const target = APPS_SCRIPT + url.search;

    let res;
    if (request.method === "POST") {
      const body = await request.text();
      res = await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: body,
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
};
