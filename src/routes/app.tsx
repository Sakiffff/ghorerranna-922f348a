import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/app.html?raw";

export const Route = createFileRoute("/app")({
  server: {
    handlers: {
      GET: () => new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } }),
    },
  },
});
