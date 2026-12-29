import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/terms.html?raw";

export const Route = createFileRoute("/terms")({
  server: {
    handlers: {
      GET: () => new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } }),
    },
  },
});
