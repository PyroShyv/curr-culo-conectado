// Mesma lista e normalização usadas pelo gatilho do banco (validar_mensagem_comunidade).
export const PALAVROES = ["porra","caralho","merda","puta","puto","buceta","boceta","cacete","foder","foda","fodase","fdp","vagabunda","vagabundo","arrombado","arrombada","viado","desgraca","desgracado","cuzao","otario","otaria","piranha","punheta","xoxota","pau no cu","vai tomar no cu","filho da puta","vsf","tnc","pqp","bosta","corno","babaca","escroto","escrota","safada","safado","retardado","imbecil"];

const DE = "áàâãäéèêëíìîïóòôõöúùûüç0134@$";
const PARA = "aaaaaeeeeiiiiooooouuuucoieaas";

export function normalizar(t: string): string {
  const trocado = [...t.toLowerCase()].map((c) => { const i = DE.indexOf(c); return i >= 0 ? PARA[i] : c; }).join("");
  return " " + trocado.replace(/[^a-z]+/g, " ") + " ";
}

export function temPalavrao(t: string): boolean {
  const n = normalizar(t);
  return PALAVROES.some((p) => n.includes(" " + p + " "));
}

export function temFoto(t: string): boolean {
  return /(data:image|\.(jpe?g|png|gif|webp|heic|bmp)(\?|\s|$))/i.test(t);
}

export function erroMensagem(t: string): string {
  const s = t.trim();
  if (!s) return "Escreva uma mensagem.";
  if (s.length > 1000) return "A mensagem pode ter até 1000 caracteres.";
  if (temPalavrao(s)) return "Mensagens com palavrões não são permitidas.";
  if (temFoto(s)) return "Não é permitido enviar fotos.";
  return "";
}
