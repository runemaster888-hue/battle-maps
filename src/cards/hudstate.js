// Who shows on screen, shared by the HUD pages and the background script that opens them
import { upcoming } from "./turns.js";
export function hudState(units, s, battle, role) {
  return {
    next: s.upNext ? upcoming(units, battle, s.groupInit) : null,
    bosses: battle.on ? units.filter((u) => u.boss && u.in && (u.visible || role === "GM")).slice(0, 3) : [],
    party: s.partyHud === "all" || (s.partyHud === "gm" && role === "GM") ? units.filter((u) => u.party && u.maxHp > 0 && u.visible).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 8) : [],
  };
}
