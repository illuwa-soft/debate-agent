import { createAgentRouter } from "@flue/runtime/routing";
import { Hono } from "hono";
import { createRequestHandler } from "react-router";
import { Hello } from "./agents/hello";

const app = new Hono<{ Bindings: Env }>();

app.route("/agents/hello", createAgentRouter(Hello));

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

app.all("*", (c) => requestHandler(c.req.raw));

export default app;
