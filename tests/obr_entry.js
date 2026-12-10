export { buildSceneItems } from "../src/obr/import.js";
import OBR from "@owlbear-rodeo/sdk";
export function fakeReady() { OBR.player.messageBus.userId = "test-user"; }
