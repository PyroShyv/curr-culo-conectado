CREATE OR REPLACE FUNCTION public.validar_mensagem_comunidade()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  norm text;
  p text;
  nome_cv text;
  palavroes text[] := ARRAY['porra','caralho','merda','puta','puto','buceta','boceta','cacete','foder','foda','fodase','fdp','vagabunda','vagabundo','arrombado','arrombada','viado','desgraca','desgracado','cuzao','otario','otaria','piranha','punheta','xoxota','pau no cu','vai tomar no cu','filho da puta','vsf','tnc','pqp','bosta','corno','babaca','escroto','escrota','safada','safado','retardado','imbecil'];
BEGIN
  NEW.texto := btrim(NEW.texto);
  NEW.cidade := btrim(NEW.cidade);
  IF NEW.texto = '' OR length(NEW.texto) > 1000 THEN
    RAISE EXCEPTION 'Mensagem vazia ou longa demais.';
  END IF;
  IF NEW.cidade = '' THEN RAISE EXCEPTION 'Escolha uma cidade.'; END IF;
  norm := ' ' || regexp_replace(translate(lower(NEW.texto), 'áàâãäéèêëíìîïóòôõöúùûüç0134@$', 'aaaaaeeeeiiiiooooouuuucoieaas'), '[^a-z]+', ' ', 'g') || ' ';
  FOREACH p IN ARRAY palavroes LOOP
    IF position(' ' || p || ' ' IN norm) > 0 THEN
      RAISE EXCEPTION 'PALAVRAO: Mensagens com palavrões não são permitidas.';
    END IF;
  END LOOP;
  IF NEW.texto ~* '(data:image|\.(jpe?g|png|gif|webp|heic|bmp)(\?|\s|$))' THEN
    RAISE EXCEPTION 'FOTO: Não é permitido enviar fotos.';
  END IF;
  SELECT nullif(btrim(nome), '') INTO nome_cv FROM public.curriculos WHERE user_id = NEW.user_id LIMIT 1;
  NEW.autor_nome := coalesce(split_part(nome_cv, ' ', 1) || CASE WHEN position(' ' IN nome_cv) > 0 THEN ' ' || split_part(nome_cv, ' ', 2) ELSE '' END, 'Participante');
  NEW.created_at := now();
  RETURN NEW;
END $$;