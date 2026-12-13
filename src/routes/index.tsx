import { createFileRoute, redirect } from "@tanstack/react-router";

// The site is plain HTML served from public/; "/" sends visitors to its home page.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ href: "/index.html" });
  },
});
