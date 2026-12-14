<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Site
- The DJ site is static HTML/CSS/JS in public/ (index.html, live.html, admin.html); "/" redirects to /index.html. Why: user imported an existing HTML site and wants it kept as-is.
- public/theme.css + theme.js are the redesign layer (loaded last); scroll-in effects toggle both ways via IntersectionObserver. Why: restyle without touching original files.
- Hero must not show the speakers/"DJ RADIO" console visual (user found it annoying).
- Effects ignore prefers-reduced-motion (renamed to "no-such" media queries). Why: user's PC had animations off and wants the same effects as on mobile.
- Site copy is Brazilian Portuguese (pt-BR), "você" form. Why: user asked to switch from European Portuguese.
