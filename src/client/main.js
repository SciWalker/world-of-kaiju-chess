import "./styles/base.css";
import "./styles/board.css";
import "./styles/controls.css";
import { KaijuChessApp } from "./app.js";

const root = document.querySelector("#app");
const app = new KaijuChessApp(root);
app.start();
