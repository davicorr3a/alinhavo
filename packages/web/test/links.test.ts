import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pasta = new URL("../telas/", import.meta.url);

describe("links que levam as respostas", () => {
  it.each(readdirSync(pasta))("%s não usa o Link do Next para isso", (arquivo) => {
    const texto = readFileSync(new URL(arquivo, pasta), "utf8");
    expect(texto).not.toMatch(/<Link\s[^>]*linkPara\(/);
  });
});
