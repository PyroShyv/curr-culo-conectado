import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { erroMensagem } from "@/lib/comunidade";

type Msg = Database["public"]["Tables"]["mensagens_comunidade"]["Row"];

export function Comunidade({ userId, admin, cidades, cidadeInicial, onEntrar }: {
  userId: string | null; admin: boolean; cidades: string[]; cidadeInicial: string; onEntrar: () => void;
}) {
  const [cidade, setCidade] = useState(cidadeInicial || cidades[0] || "");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!cidade && (cidadeInicial || cidades[0])) setCidade(cidadeInicial || cidades[0] || ""); }, [cidade, cidadeInicial, cidades]);

  const carregar = useCallback(async () => {
    if (!cidade || !userId) return;
    const { data } = await supabase.from("mensagens_comunidade").select("*").eq("cidade", cidade).order("created_at", { ascending: false }).limit(100);
    setMsgs((data ?? []).reverse());
  }, [cidade, userId]);

  useEffect(() => {
    if (!cidade || !userId) return;
    void carregar();
    const canal = supabase
      .channel(`comunidade-${cidade}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "mensagens_comunidade", filter: `cidade=eq.${cidade}` }, (p) => {
        const m = p.new as Msg;
        setMsgs((a) => (a.some((x) => x.id === m.id) ? a : [...a, m]));
      })
      .subscribe();
    return () => { void supabase.removeChannel(canal); };
  }, [cidade, userId, carregar]);

  useEffect(() => { fim.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const problema = erroMensagem(texto);
    if (problema) { setErro(problema); return; }
    if (!userId) return;
    setEnviando(true); setErro("");
    const { data, error } = await supabase.from("mensagens_comunidade").insert({ user_id: userId, cidade, texto: texto.trim() }).select().single();
    setEnviando(false);
    if (error) {
      setErro(error.message.includes("PALAVRAO") ? "Mensagens com palavrões não são permitidas." : error.message.includes("FOTO") ? "Não é permitido enviar fotos." : "Não foi possível enviar. Tente de novo.");
      return;
    }
    setTexto("");
    if (data) setMsgs((a) => (a.some((x) => x.id === data.id) ? a : [...a, data]));
  }

  async function apagar(id: string) {
    const { error } = await supabase.from("mensagens_comunidade").delete().eq("id", id);
    if (!error) setMsgs((a) => a.filter((m) => m.id !== id));
  }

  if (!userId) {
    return (
      <section className="card com-card">
        <h1>Comunidade</h1>
        <p className="dica">Entre na sua conta para conversar com as pessoas da sua cidade.</p>
        <button className="btn" type="button" onClick={onEntrar}>Entrar ou criar conta</button>
      </section>
    );
  }

  if (cidades.length === 0) {
    return (
      <section className="card com-card">
        <h1>Comunidade</h1>
        <p className="dica">Informe sua cidade no seu currículo para entrar no chat da sua cidade.</p>
      </section>
    );
  }

  return (
    <section className="card com-card">
      <div className="com-topo">
        <div>
          <h1>Comunidade</h1>
          <p className="dica">Converse com quem é da sua cidade. Só texto: palavrões e fotos não são permitidos.</p>
        </div>
        <label className="com-cidade">
          <span>Cidade</span>
          <select value={cidade} onChange={(e) => setCidade(e.target.value)}>
            {cidades.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <div className="com-lista" aria-live="polite">
        {msgs.length === 0 && <p className="dica com-vazio">Ainda não há mensagens em {cidade}. Seja a primeira pessoa a escrever!</p>}
        {msgs.map((m) => {
          const meu = m.user_id === userId;
          return (
            <div key={m.id} className={`com-msg${meu ? " meu" : ""}`}>
              <div className="com-autor">{meu ? "Você" : m.autor_nome} · {new Date(m.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</div>
              <p>{m.texto}</p>
              {(meu || admin) && <button type="button" className="com-apagar" onClick={() => void apagar(m.id)}>Apagar</button>}
            </div>
          );
        })}
        <div ref={fim} />
      </div>
      <form className="com-form" onSubmit={enviar}>
        <textarea aria-label="Sua mensagem" placeholder={`Escreva para ${cidade}…`} maxLength={1000} value={texto} onChange={(e) => { setTexto(e.target.value); setErro(""); }} onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); setErro("Não é permitido enviar fotos."); } }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
        <button className="btn" type="submit" disabled={enviando || !cidade}>{enviando ? "Enviando…" : "Enviar"}</button>
      </form>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </section>
  );
}
