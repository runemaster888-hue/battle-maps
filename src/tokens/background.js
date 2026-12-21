// Runs while the GM has a room open: keeps their token library in step between computers.
import OBR from "@owlbear-rodeo/sdk";
import { startSync } from "./sync.js";

OBR.onReady(() => startSync());
