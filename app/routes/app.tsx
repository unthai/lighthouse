import { json } from "@remix-run/node";
import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { AppProvider as PolarisAppProvider } from "@shopify/polaris";
import { NavMenu } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { authenticate } from "../shopify.server";
import type { LinksFunction, LoaderFunctionArgs } from "@remix-run/node";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: polarisStyles },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  // This is the public Shopify app client ID (not a secret). Required by App Bridge.
  return json({ shopifyAppClientId: process.env.SHOPIFY_API_KEY || "" });
};

export default function App() {
  const { shopifyAppClientId } = useLoaderData<typeof loader>();

  return (
    <AppProvider isEmbeddedApp apiKey={shopifyAppClientId}>
      <PolarisAppProvider i18n={{}}>
        <NavMenu>
          <Link to="/app" rel="home">
            Audit Dashboard
          </Link>
          <Link to="/app/batch">Batch Audit</Link>
          <Link to="/app/history">Audit History</Link>
          <Link to="/app/billing">Billing</Link>
          <Link to="/app/ucp-generator">UCP Generator</Link>
        </NavMenu>
        <Outlet />
      </PolarisAppProvider>
    </AppProvider>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = boundary.headers;
