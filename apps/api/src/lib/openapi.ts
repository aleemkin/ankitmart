import { OpenAPIRegistry, OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";

/** Every route registers itself here (see `defineRoute`), so the spec always matches the code. */
export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

/**
 * Builds the OpenAPI document. It uses OpenAPI 3.0, because the Dart client generator supports
 * 3.0 fully and 3.1 only partly.
 */
export function buildOpenApiDocument() {
  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: "3.0.3",
    info: { title: "AnkitMart API", version: "1.0.0" },
    servers: [{ url: "https://api.ankitmart.in" }],
  });
}
