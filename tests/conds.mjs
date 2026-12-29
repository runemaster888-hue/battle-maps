// act() compares writeUnit() before and after, so what it returns must not change afterwards
import assert from "node:assert"; import { readUnit, writeUnit, addCond, endTurn, UNIT_KEY } from "../src/cards/model.js";
const u = readUnit({ id: "a", name: "A", metadata: { [UNIT_KEY]: { in: true, conds: [{ n: "Prone" }, { n: "Bane", r: 3 }] } } }), was = writeUnit(u), copy = JSON.stringify(was);
addCond(u, "Blinded"); endTurn(u, [u]); assert.equal(JSON.stringify(was), copy); assert.deepEqual(writeUnit(u)[UNIT_KEY].conds, [{ n: "Prone" }, { n: "Bane", r: 2 }, { n: "Blinded" }]); console.log("conds ok");
