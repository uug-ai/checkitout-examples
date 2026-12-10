# Checkitout Widget Examples

## Bumping releases

Run **Actions > Bump release > Run workflow** and choose `patch` (default),
`minor`, or `major`. The workflow calls
`uug-ai/workflows/.github/workflows/release-bump.yml@main` to create the next
version tag and GitHub release with generated notes. Concurrent bumps are
serialized. It does not update package versions.

The shared workflow uses `GITHUB_TOKEN`, so the resulting release does not
trigger the existing release-container workflow automatically.

This app shows how to add the Checkitout checkout widget to an existing site. The widget is distributed as a CSS file plus a UMD JavaScript bundle, so it can be used from plain HTML, React, Vue, server-rendered pages, or any other frontend that can render a button or link.

The live example integration is in `app/src/sites/wilde-westen/WildeWestenDetail.tsx`.

## Quick start

Add the widget stylesheet and script once on every page where checkout can be opened. In this repo they are served from `app/public/assets`:

```html
<link rel="stylesheet" href="/assets/checkout-plugin.css" />
<script src="/assets/checkout-plugin.umd.js" defer></script>
```

The app configures the widget through `window.CheckoutPluginConfig.apiBaseUrl`.
Development defaults to `http://localhost:8000/api`; production builds default to
`https://api.checkitout.uug.ai/api`. Override either with `VITE_API_BASE_URL`.
This must be the CheckItOut proxy URL: the updated backend forwards Urbain
requests to `https://api.urbain.app/v1`, the production API for
`https://checkitout.urbain.app`. Do not point the widget directly at either Urbain
URL, because it uses the CheckItOut proxy's authentication and product routes.

Then add the `checkout-plugin` class to the element that should open the widget:

```html
<button type="button" class="checkout-plugin">
  Buy tickets
</button>
```

The plugin auto-initializes when the script loads. It listens for clicks on any element with the `checkout-plugin` class, including elements rendered later by a client-side framework.

## Passing checkout data

Use `data-*` attributes on the trigger element for checkout context. Each event
defines a `tickets` array with a `productId` and `label` for each checkout option.
Jazz Cats Festival has two options: Duur ticket (product `44`, N9 concert voucher)
and Goedkoop ticket (product `4`, Wild Card). Other events use product `4`. These are
the products of the "Check It Out" community in production Urbain; a product ID
that doesn't exist there shows the widget's "Oeps" error screen. Coin prices are
fetched by the widget when the selected ticket is opened.
The buttons set `data-include-muntuit="true"`, so the task list also shows
volunteer tasks shared by the main Muntuit community (Urbain's default is to
leave them out).
The demo places its public integration key directly in each button's
`data-api-key`; no token environment variable or repository secret is needed.

```tsx
{event.tickets.map(ticket => (
  <button
    key={ticket.productId}
    type="button"
    className="ww-detail-ticket-btn checkout-plugin"
    data-event-id={event.id}
    data-event-name={event.name}
    data-product-id={ticket.productId}
    data-api-key="YOUR_PUBLIC_URBAIN_API_KEY"
  >
    {ticket.label}
  </button>
))}
```

The bundled widget requires the Urbain product ID and retrieves the current coin
cost from the Checkitout API:

```html
<button
  type="button"
  class="checkout-plugin"
  data-event-id="jazz-cats"
  data-event-name="Jazz Cats"
  data-product-id="44"
  data-api-key="YOUR_PUBLIC_URBAIN_API_KEY"
  data-include-muntuit="true"
>
  Duur ticket
</button>
```

Attribute reference:

| Attribute | Required | Description |
| --- | --- | --- |
| `class="checkout-plugin"` | Yes | Marks an element as a checkout trigger. |
| `data-event-id` | Recommended | Your event, product, plan, or item identifier. |
| `data-event-name` | Recommended | Human-readable name for the item being purchased. |
| `data-product-id` | Yes | Numeric Urbain product ID used to retrieve the current coin price. |
| `data-api-key` | No | Public production Urbain integration key for checkout. Forwarded as `X-API-Key` for products, login, registration, and task loading. Omitted keys require the optional backend `URBAIN_API_KEY` fallback. |

The widget and API must both support `X-API-Key`; deploy the updated API and
widget bundle together. Keys in HTML are visible to visitors, so only use keys
intended for public widget integrations.

The key is scoped to the selected button's checkout; opening a different button
selects that button's key. When `data-api-key` is set, no backend integration-key
environment variable is required. Profile and task-subscription requests use the
authenticated user's Bearer token instead.

## React integration example

For React, load the CSS and script in your HTML shell, then add the trigger class in JSX:

```tsx
type CheckoutButtonProps = {
  event: {
    id: string
    name: string
  }
  ticket: {
    productId: number
    label: string
  }
}

export function CheckoutButton({ event, ticket }: CheckoutButtonProps) {
  return (
    <button
      type="button"
      className="checkout-plugin"
      data-event-id={event.id}
      data-event-name={event.name}
      data-product-id={ticket.productId}
      data-api-key="YOUR_PUBLIC_URBAIN_API_KEY"
    >
      {ticket.label}
    </button>
  )
}
```

Because the widget uses delegated click handling, you do not need a React effect for buttons that mount after the script loads.

## Local development

The example ticket buttons already contain the public Urbain integration key
as a plain-text `data-api-key` attribute. The widget forwards it to CheckItOut API
as `X-API-Key`; no `VITE_URBAIN_API_KEY` setting is required.

To override the API URL, copy `app/.env.example` to `app/.env.local`.
`VITE_API_BASE_URL=http://localhost:8000/api` selects the updated local backend.
Only clients without a button key need the backend `URBAIN_API_KEY` fallback.
Local environment files are Git-ignored; restart Vite after changing them.
Button keys are visible to visitors, so never use Azure OpenAI keys or private
credentials here.

In VS Code, select **CheckItOut Examples** in Run and Debug to start the app at
`http://localhost:5174`, or **CheckItOut Examples + API** to launch the updated
backend alongside it. These entries use the existing **Widget Example: Start**
task.

Install dependencies and run the example app:

```sh
cd app
npm install
npm run dev
```

Build the app before publishing changes:

```sh
cd app
npm run build
```

### Container releases

No API-token repository secret or Docker build argument is required: the demo's
public integration key is included in the button source. Optionally set the
repository variable `VITE_API_BASE_URL` to override the production CheckItOut
proxy URL. The release workflow passes that value to the Docker build. Local
environment files are excluded from the Docker build context.

For a manual container build with an API URL override, export it in your shell
and run:

```sh
docker build \
  --build-arg VITE_API_BASE_URL="$VITE_API_BASE_URL" \
  -t checkitout-examples app
```

The API URL is a frontend build-time value, and the public key is part of the
button source. Rebuild the app or container after changing either; setting
environment variables only on the running Nginx container has no effect.

## Updating the bundled widget

Copy a new plugin build into the example before publishing:

```sh
cp ../checkitout/checkout-plugin/dist/checkout-plugin.umd.cjs app/public/assets/checkout-plugin.umd.js
cp ../checkitout/checkout-plugin/dist/checkout-plugin.css app/public/assets/checkout-plugin.css
```

The app adds a content-derived `?v=` version to the widget's JavaScript and CSS
URLs, so updating either bundled file changes its browser cache key. Nginx also
requires the app HTML to be revalidated before reuse.

If product lookup works but login returns `Urbain API key is not configured`,
inspect the failed login request in browser developer tools: it must include
`X-API-Key` from the selected button. Confirm the page loads the versioned widget
script, not an older unversioned bundle. Redeploy the updated API and examples
together, then hard-refresh or open a private window once to discard older
cached HTML.
