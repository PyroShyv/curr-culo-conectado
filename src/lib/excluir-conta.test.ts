import { describe, expect, it, vi } from "vitest";
import { removerContaAdministrativamente } from "./excluir-conta";

function operacoes() {
  return { removerAcesso: vi.fn().mockResolvedValue({ error: null }), apagarConta: vi.fn().mockResolvedValue({ error: null }), apagarCurriculos: vi.fn().mockResolvedValue({ error: null }) };
}

describe("exclusão administrativa de contas", () => {
  it("impede alunos de excluir contas", async () => {
    const ops = operacoes();
    await expect(removerContaAdministrativamente(false, "aluno", "outro", ops)).rejects.toThrow();
    expect(ops.apagarConta).not.toHaveBeenCalled();
  });
  it("permite ao administrador excluir outra conta e seus currículos", async () => {
    const ops = operacoes();
    expect((await removerContaAdministrativamente(true, "admin", "aluno", ops)).ok).toBe(true);
    expect(ops.removerAcesso).toHaveBeenCalledOnce();
    expect(ops.apagarConta).toHaveBeenCalledOnce();
    expect(ops.apagarCurriculos).toHaveBeenCalledOnce();
    expect(ops.apagarConta.mock.invocationCallOrder[0]).toBeLessThan(ops.apagarCurriculos.mock.invocationCallOrder[0] ?? 0);
  });
  it("protege a própria conta administrativa", async () => {
    const ops = operacoes();
    expect((await removerContaAdministrativamente(true, "admin", "admin", ops)).ok).toBe(false);
    expect(ops.removerAcesso).not.toHaveBeenCalled();
    expect(ops.apagarConta).not.toHaveBeenCalled();
  });
  it("preserva o último administrador quando a proteção transacional recusa", async () => {
    const ops = operacoes();
    ops.removerAcesso.mockResolvedValue({ error: { message: "LAST_ADMIN" } });
    expect((await removerContaAdministrativamente(true, "admin", "ultimo", ops)).ok).toBe(false);
    expect(ops.apagarConta).not.toHaveBeenCalled();
    expect(ops.apagarCurriculos).not.toHaveBeenCalled();
  });
  it("não apaga currículos quando a exclusão da conta falha", async () => {
    const ops = operacoes();
    ops.apagarConta.mockResolvedValue({ error: { message: "falha" } });
    expect((await removerContaAdministrativamente(true, "admin", "aluno", ops)).ok).toBe(false);
    expect(ops.apagarCurriculos).not.toHaveBeenCalled();
  });
  it("informa falha na limpeza em vez de declarar exclusão completa", async () => {
    const ops = operacoes();
    ops.apagarCurriculos.mockResolvedValue({ error: { message: "falha" } });
    expect((await removerContaAdministrativamente(true, "admin", "aluno", ops)).ok).toBe(false);
  });
});