// Only seen if Owlbear's drop-down stays open: the background page normally swaps it for the tracker
import { OBR, tell } from "./obr.js";
import { followTheme } from "./theme.js";
OBR.onReady(() => { followTheme(); document.getElementById("go").onclick = () => { tell({ type: "toggle-tracker" }); OBR.action.close(); }; });
