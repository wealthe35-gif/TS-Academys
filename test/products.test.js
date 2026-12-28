const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createApp } = require("../app");

let server;
let baseUrl;

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function request(path, options) {
  return fetch(`${baseUrl}${path}`, options);
}

test("creates, reads, updates, and deletes a product", async () => {
  const createResponse = await request("/products", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "  Keyboard ", price: 49.99, description: "Compact" }),
  });
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();
  assert.equal(created.name, "Keyboard");
  assert.equal(typeof created.id, "string");

  const listResponse = await request("/products");
  assert.deepEqual(await listResponse.json(), [created]);

  const readResponse = await request(`/products/${created.id}`);
  assert.deepEqual(await readResponse.json(), created);

  const updateResponse = await request(`/products/${created.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ price: 39.99 }),
  });
  assert.equal(updateResponse.status, 200);
  assert.deepEqual(await updateResponse.json(), { ...created, price: 39.99 });

  const deleteResponse = await request(`/products/${created.id}`, { method: "DELETE" });
  assert.equal(deleteResponse.status, 204);
  assert.equal((await request(`/products/${created.id}`)).status, 404);
});

test("rejects invalid products and reports missing products", async () => {
  const invalidResponse = await request("/products", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: " ", price: -1 }),
  });
  assert.equal(invalidResponse.status, 400);

  assert.equal((await request("/products/missing")).status, 404);
  assert.equal((await request("/products/missing", { method: "DELETE" })).status, 404);
});
