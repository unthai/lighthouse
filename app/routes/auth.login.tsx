import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";
import { login } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const errors = {
    shop: url.searchParams.get("shop")
      ? undefined
      : "A store URL is required",
  };

  return json({ errors, polarisTranslations: {} });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const errors = await login(request);
  return json(errors);
};

export default function Auth() {
  const { errors } = useLoaderData<typeof loader>();

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
      <div style={{ maxWidth: 400, width: "100%", padding: 20 }}>
        <h1>Project Lighthouse</h1>
        <p>Log in to your Shopify store to get started.</p>
        <Form method="post">
          <label htmlFor="shop">
            <span>Store URL</span>
            <input
              id="shop"
              name="shop"
              type="text"
              placeholder="your-store.myshopify.com"
              style={{ width: "100%", padding: 8, marginTop: 4, marginBottom: 8 }}
            />
            {errors?.shop && <p style={{ color: "red" }}>{errors.shop}</p>}
          </label>
          <button type="submit" style={{ padding: "8px 16px", cursor: "pointer" }}>
            Log in
          </button>
        </Form>
      </div>
    </div>
  );
}
