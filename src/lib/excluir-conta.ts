import { exigirAdministrador } from "./admin-schema";

type Resultado = { ok: boolean; mensagem: string };
type Operacoes = {
  removerAcesso: () => Promise<{ error: { message: string } | null }>;
  apagarConta: () => Promise<{ error: { message: string } | null }>;
  apagarCurriculos: () => Promise<{ error: { message: string } | null }>;
};

export async function removerContaAdministrativamente(
  administrador: boolean, autorId: string, alvoId: string, operacoes: Operacoes,
): Promise<Resultado> {
  exigirAdministrador(administrador);
  if (autorId === alvoId) return { ok: false, mensagem: "Você não pode excluir a própria conta administrativa." };
  // Reuse the transactional last-administrator guard before deleting Auth data.
  const acesso = await operacoes.removerAcesso();
  if (acesso.error) return { ok: false, mensagem: acesso.error.message.includes("LAST_ADMIN") ? "Não é possível excluir o último administrador." : "Não foi possível preparar a exclusão da conta." };
  const conta = await operacoes.apagarConta();
  if (conta.error) return { ok: false, mensagem: "Não foi possível excluir a conta. Se era administradora, seu acesso administrativo foi removido." };
  const curriculos = await operacoes.apagarCurriculos();
  if (curriculos.error) return { ok: false, mensagem: "A conta foi excluída, mas o currículo ainda precisa ser removido na aba Currículos." };
  return { ok: true, mensagem: "Conta e currículos excluídos definitivamente." };
}