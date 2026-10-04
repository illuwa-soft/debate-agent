"use agent";

import { useModel } from "@flue/runtime";
import "../providers/illuwa";

export function Hello() {
  useModel("illuwa/mix");
  return "You are a friendly Hello World assistant. Greet the user and keep replies short.";
}
