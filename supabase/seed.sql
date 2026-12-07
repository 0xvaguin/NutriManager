-- Seed para perfil da nutricionista Sabrina Sander
INSERT INTO public.perfil_nutricionista (user_id, nome_completo, instagram, crn, especialidade, formula_padrao)
VALUES ('420a420a-420a-420a-420a-420a420a420a', 'Sabrina Sander', '@nutri.sabrinasander', 'CRN-X 00000', 'Nutrição Clínica e Comportamental', 'mifflin_st_jeor');

-- Seed para pacientes de exemplo
INSERT INTO public.pacientes (nutricionista_id, nome, email, telefone, data_nascimento, sexo, objetivo, nivel_atividade, status)
VALUES 
  ('420a420a-420a-420a-420a-420a420a420a', 'João Silva', 'joao.silva@example.com', '+5511987654321', '1990-05-15', 'masculino', 'emagrecimento', 'moderado', 'ativo'),
  ('420a420a-420a-420a-420a-420a420a420a', 'Maria Oliveira', 'maria.oliveira@example.com', '+5521987654320', '1985-11-22', 'feminino', 'reeducacao_alimentar', 'leve', 'ativo');