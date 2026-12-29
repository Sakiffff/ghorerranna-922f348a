import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/privacy.html?raw";

export const Route = createFileRoute("/privacy")({
  server: {
    handlers: {
      GET: () => new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } }),
    },
  },
});
