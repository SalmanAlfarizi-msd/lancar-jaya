import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateConfig,
  defaultConfig,
  calculatePrice,
} from "../packages/domain";
import { products } from "../packages/domain/seed";
test("all seed products are valid and integer priced", () => {
  for (const p of products) {
    const c = validateConfig(defaultConfig(p));
    assert.ok(Number.isSafeInteger(calculatePrice(c).total));
    assert.equal(calculatePrice(c).total, p.price);
  }
});
test("storage bounds, steps, spans and drawers reject impossible inputs", () => {
  const c = defaultConfig(products[0]);
  for (const width of [399, 3201, 1801])
    assert.throws(() =>
      validateConfig({ ...c, dimensionsMm: { ...c.dimensionsMm, width } }),
    );
  assert.throws(() =>
    validateConfig({ ...c, sections: 1, compartments: ["open"] }),
  );
  assert.throws(() =>
    validateConfig({
      ...c,
      dimensionsMm: { ...c.dimensionsMm, depth: 240 },
      compartments: ["drawer", "open", "open", "open"],
    }),
  );
  assert.throws(() => validateConfig({ ...c, materialId: "boucle" }));
});
test("sofa graph rejects overlapping and disconnected modules", () => {
  const c = defaultConfig(products.find((p) => p.kind === "sofa")!);
  assert.throws(() =>
    validateConfig({
      ...c,
      modules: [
        { id: "1", x: 0, y: 0 },
        { id: "2", x: 0, y: 0 },
      ],
    }),
  );
  assert.throws(() =>
    validateConfig({
      ...c,
      modules: [
        { id: "1", x: 0, y: 0 },
        { id: "2", x: 2, y: 0 },
      ],
    }),
  );
  assert.throws(() =>
    validateConfig({ ...c, dimensionsMm: { ...c.dimensionsMm, width: 3000 } }),
  );
});
test("price changes with material, depth and hardware without floating money", () => {
  const c = defaultConfig(products[0]),
    base = calculatePrice(c);
  assert.ok(calculatePrice({ ...c, materialId: "veneer" }).total > base.total);
  assert.ok(
    calculatePrice({ ...c, dimensionsMm: { ...c.dimensionsMm, depth: 500 } })
      .total > base.total,
  );
  assert.ok(
    calculatePrice({ ...c, compartments: ["drawer", "open", "open", "open"] })
      .total > base.total,
  );
});
