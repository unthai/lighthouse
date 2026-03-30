import type { AdminClient, ShopifyProduct } from "./types";

const PRODUCT_QUERY = `
  query GetProductForAudit($id: ID!) {
    product(id: $id) {
      id
      title
      description
      descriptionHtml
      tags
      vendor
      productType
      handle
      status
      totalInventory
      onlineStoreUrl
      seo { title description }
      metafields(first: 50) {
        edges { node { namespace key value type } }
      }
      variants(first: 50) {
        edges {
          node {
            id sku price compareAtPrice availableForSale
            inventoryQuantity barcode
            selectedOptions { name value }
          }
        }
      }
      media(first: 10) {
        edges {
          node {
            ... on MediaImage {
              image { url altText }
              mediaContentType
            }
          }
        }
      }
    }
  }
`;

export async function fetchProductForAudit(
  admin: AdminClient,
  productId: string
): Promise<ShopifyProduct | null> {
  const response = await admin.graphql(PRODUCT_QUERY, { variables: { id: productId } });
  const result = await response.json();

  if (result.errors && Array.isArray(result.errors) && result.errors.length > 0) {
    throw new Error(`GraphQL errors: ${result.errors.map((e: { message: string }) => e.message).join(", ")}`);
  }

  const p = result.data?.product as Record<string, unknown> | null;
  if (!p) return null;

  type Edge<T> = { edges: Array<{ node: T }> };

  return {
    id: p.id as string,
    title: p.title as string,
    description: p.description as string,
    descriptionHtml: p.descriptionHtml as string,
    tags: p.tags as string[],
    vendor: p.vendor as string,
    productType: p.productType as string,
    handle: p.handle as string,
    status: p.status as string,
    totalInventory: p.totalInventory as number,
    onlineStoreUrl: p.onlineStoreUrl as string | null,
    seo: p.seo as { title: string | null; description: string | null },
    metafields: (p.metafields as Edge<Record<string, unknown>>).edges.map((e) => ({
      namespace: e.node.namespace as string,
      key: e.node.key as string,
      value: e.node.value as string,
      type: e.node.type as string,
    })),
    variants: (p.variants as Edge<Record<string, unknown>>).edges.map((e) => ({
      id: e.node.id as string,
      sku: e.node.sku as string | null,
      price: e.node.price as string,
      compareAtPrice: e.node.compareAtPrice as string | null,
      availableForSale: e.node.availableForSale as boolean,
      inventoryQuantity: e.node.inventoryQuantity as number,
      barcode: e.node.barcode as string | null,
      selectedOptions: e.node.selectedOptions as Array<{ name: string; value: string }>,
    })),
    media: (p.media as Edge<Record<string, unknown>>).edges
      .filter((e) => e.node.image)
      .map((e) => ({
        url: (e.node.image as { url: string }).url,
        altText: (e.node.image as { altText: string | null }).altText,
        mediaContentType: e.node.mediaContentType as string,
      })),
  };
}

export async function searchProducts(
  admin: AdminClient,
  query: string
): Promise<Array<{ id: string; title: string; handle: string; status: string; imageUrl: string | null }>> {
  const SEARCH_QUERY = `
    query SearchProducts($query: String!) {
      products(first: 10, query: $query) {
        edges {
          node {
            id title handle status
            media(first: 1) {
              edges { node { ... on MediaImage { image { url } } } }
            }
          }
        }
      }
    }
  `;
  const response = await admin.graphql(SEARCH_QUERY, { variables: { query } });
  const result = await response.json();

  if (result.errors && Array.isArray(result.errors) && result.errors.length > 0) {
    throw new Error(`GraphQL errors: ${result.errors.map((e: { message: string }) => e.message).join(", ")}`);
  }

  type ProductEdge = { node: Record<string, unknown> };
  const products = (result.data as { products: { edges: ProductEdge[] } }).products;
  return products.edges.map((e) => ({
    id: e.node.id as string,
    title: e.node.title as string,
    handle: e.node.handle as string,
    status: e.node.status as string,
    imageUrl:
      ((e.node.media as { edges: Array<{ node: Record<string, unknown> }> }).edges[0]
        ?.node as { image?: { url: string } } | undefined)?.image?.url ?? null,
  }));
}
