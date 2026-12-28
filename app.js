const express = require("express");
const { randomUUID } = require("node:crypto");

function validateProduct(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const allowedFields = ["name", "price", "description"];
  const hasField = allowedFields.some((field) => Object.hasOwn(body, field));
  if (partial && !hasField) {
    return { error: "Provide at least one product field to update" };
  }

  if (!partial || Object.hasOwn(body, "name")) {
    if (typeof body.name !== "string" || body.name.trim() === "") {
      return { error: "name must be a non-empty string" };
    }
  }

  if (!partial || Object.hasOwn(body, "price")) {
    if (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price < 0) {
      return { error: "price must be a non-negative number" };
    }
  }

  if (Object.hasOwn(body, "description") && typeof body.description !== "string") {
    return { error: "description must be a string" };
  }

  const product = {};
  for (const field of allowedFields) {
    if (Object.hasOwn(body, field)) {
      product[field] = field === "name" ? body[field].trim() : body[field];
    }
  }
  return { product };
}

function createApp(products = new Map()) {
  const app = express();
  app.use(express.json());

  app.post("/products", (req, res) => {
    const result = validateProduct(req.body);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const product = { id: randomUUID(), ...result.product };
    products.set(product.id, product);
    return res.status(201).json(product);
  });

  app.get("/products", (_req, res) => {
    res.json(Array.from(products.values()));
  });

  app.get("/products/:id", (req, res) => {
    const product = products.get(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    return res.json(product);
  });

  app.put("/products/:id", (req, res) => {
    const currentProduct = products.get(req.params.id);
    if (!currentProduct) {
      return res.status(404).json({ error: "Product not found" });
    }

    const result = validateProduct(req.body);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const product = { id: currentProduct.id, ...result.product };
    products.set(product.id, product);
    return res.json(product);
  });

  app.patch("/products/:id", (req, res) => {
    const currentProduct = products.get(req.params.id);
    if (!currentProduct) {
      return res.status(404).json({ error: "Product not found" });
    }

    const result = validateProduct(req.body, { partial: true });
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const product = { ...currentProduct, ...result.product };
    products.set(product.id, product);
    return res.json(product);
  });

  app.delete("/products/:id", (req, res) => {
    if (!products.has(req.params.id)) {
      return res.status(404).json({ error: "Product not found" });
    }
    products.delete(req.params.id);
    return res.status(204).end();
  });

  return app;
}

module.exports = { createApp };
