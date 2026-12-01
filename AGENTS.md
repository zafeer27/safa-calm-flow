<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> Type route boundary components (error, not-found) with the router's own
> exported props types such as `ErrorComponentProps` rather than hand-written
> prop shapes — the router widens those props across minor releases, so inline
> types break typecheck on the next framework bump.
<!-- LOVABLE:END -->

- Keep external incident feeds isolated in a dedicated browser client exposing only paged reads and INSERT/UPDATE subscriptions, so Lovable Cloud auth and writes stay separate.
