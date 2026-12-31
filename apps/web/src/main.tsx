import { configurarApi, lectorHttp, type RegistroDeCuentas } from "@titivox-edu/api";
import { AuthProvider } from "@titivox-edu/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import usuarios from "../../../usuarios.json";
import { App } from "./App";
import "./index.css";

configurarApi({ usuarios: usuarios as RegistroDeCuentas, leerJson: lectorHttp(`${import.meta.env.BASE_URL}datos/`) });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>
);
