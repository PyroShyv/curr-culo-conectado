import { describe, expect, it } from "vitest";
import { erroMensagem } from "./comunidade";

describe("comunidade", () => {
  it("bloqueia palavrões, mesmo com acento, maiúscula ou disfarce", () => {
    expect(erroMensagem("que PORRA é essa")).not.toBe("");
    expect(erroMensagem("m3rda")).not.toBe("");
    expect(erroMensagem("vai tomar no cu")).not.toBe("");
  });
  it("não bloqueia palavras normais que contêm trechos parecidos", () => {
    expect(erroMensagem("Computador novo na casa da paciente")).toBe("");
    expect(erroMensagem("Bom dia, alguém tem vaga em Gurupi?")).toBe("");
  });
  it("bloqueia envio de fotos", () => {
    expect(erroMensagem("olha https://x.com/foto.jpg")).not.toBe("");
    expect(erroMensagem("data:image/png;base64,AAA")).not.toBe("");
  });
  it("rejeita mensagem vazia", () => {
    expect(erroMensagem("   ")).not.toBe("");
  });
});
