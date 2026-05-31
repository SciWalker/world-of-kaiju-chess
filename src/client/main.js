import "./styles/base.css";
import "./styles/board.css";
import "./styles/controls.css";
import { KaijuChessApp } from "./app.js";
import { initializeFirebaseClient } from "./firebase/index.js";

initializeFirebaseClient();

const root = document.querySelector("#app");
const app = new KaijuChessApp(root);
app.start();
