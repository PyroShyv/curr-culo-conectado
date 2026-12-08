CREATE OR REPLACE FUNCTION public.cidade_do_usuario(_user_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT nullif(lower(btrim(cidade)), '') FROM public.curriculos WHERE user_id = _user_id LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.cidade_do_usuario(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cidade_do_usuario(uuid) TO authenticated, service_role;

DROP POLICY "Usuarios logados leem a comunidade" ON public.mensagens_comunidade;
CREATE POLICY "Le mensagens da propria cidade" ON public.mensagens_comunidade
  FOR SELECT TO authenticated USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR lower(btrim(cidade)) = public.cidade_do_usuario(auth.uid())
  );

DROP POLICY "Usuario envia como ele mesmo" ON public.mensagens_comunidade;
CREATE POLICY "Usuario envia na propria cidade" ON public.mensagens_comunidade
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND (public.has_role(auth.uid(), 'admin'::app_role) OR lower(btrim(cidade)) = public.cidade_do_usuario(auth.uid()))
  );