-- =========================================================
-- seed.sql — Dados iniciais de demonstração
-- Dra. Sabrina Sander (@nutri.sabrinasander) + 2 pacientes.
--
-- Execute DEPOIS de supabase/schema.sql.
-- Idempotente: todos os INSERTs usam ON CONFLICT DO NOTHING.
--
-- Credenciais locais criadas para a nutricionista:
--   e-mail: sabrina.sander@nutri.local
--   senha:  Nutri@2026
-- Troque a senha no primeiro acesso (Supabase Auth > Users).
-- =========================================================

-- =========================================================
-- 0. USUÁRIO DE AUTENTICAÇÃO DA NUTRICIONISTA
-- =========================================================
DO $$
DECLARE
  v_user_id   UUID := '11111111-1111-4111-8111-111111111111';
  v_email     TEXT := 'sabrina.sander@nutri.local';
  v_password  TEXT := 'Nutri@2026';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user_id) THEN
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_password, gen_salt('bf')),
      NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"nome_completo":"Sabrina Sander"}'::jsonb,
      NOW(),
      NOW(),
      '',
      '',
      '',
      ''
    );
  END IF;

  -- Identidade de e-mail (necessária para login por senha em instalações locais).
  BEGIN
    INSERT INTO auth.identities (
      id,
      user_id,
      provider_id,
      provider,
      identity_data,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      '11111111-1111-4111-8111-111111111112',
      v_user_id,
      v_user_id::text,
      'email',
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true),
      NOW(),
      NOW(),
      NOW()
    )
    ON CONFLICT DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'auth.identities não populado (%): %', SQLSTATE, SQLERRM;
  END;
END $$;

-- =========================================================
-- 1. PERFIL DA NUTRICIONISTA
-- =========================================================
INSERT INTO public.perfil_nutricionista (
  id,
  user_id,
  nome_completo,
  instagram,
  crn,
  especialidade,
  telefone_whatsapp,
  email_contato,
  formula_padrao
) VALUES (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  'Sabrina Sander',
  '@nutri.sabrinasander',
  'CRN-10 12345',
  'Nutrição Clínica e Comportamental',
  '+5548999990000',
  'sabrina.sander@nutri.local',
  'mifflin_st_jeor'
)
ON CONFLICT (user_id) DO NOTHING;

-- =========================================================
-- 2. PACIENTES DE EXEMPLO
-- =========================================================
INSERT INTO public.pacientes (
  id,
  nutricionista_id,
  nome,
  email,
  telefone,
  data_nascimento,
  sexo,
  objetivo,
  nivel_atividade,
  restricoes_alimentares,
  alergias,
  preferencias,
  observacoes_clinicas,
  status
) VALUES
  (
    '33333333-3333-4333-8333-333333333331',
    '11111111-1111-4111-8111-111111111111',
    'João Silva',
    'joao.silva@example.com',
    '+5511987654321',
    '1990-05-15',
    'masculino',
    'emagrecimento',
    'moderado',
    ARRAY['lactose']::TEXT[],
    ARRAY['camarão']::TEXT[],
    'Gosta de refeições práticas; prefere frango a carne vermelha.',
    'Hipertensão leve controlada. Sem uso de suplementos.',
    'ativo'
  ),
  (
    '33333333-3333-4333-8333-333333333332',
    '11111111-1111-4111-8111-111111111111',
    'Maria Oliveira',
    'maria.oliveira@example.com',
    '+5521987654320',
    '1985-11-22',
    'feminino',
    'reeducacao_alimentar',
    'leve',
    ARRAY['glúten']::TEXT[],
    ARRAY['castanha-de-caju']::TEXT[],
    'Rotina corrida; almoça fora de casa durante a semana.',
    'Histórico familiar de diabetes tipo 2. Nega uso de medicações.',
    'ativo'
  )
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- 3. AVALIAÇÕES ANTROPOMÉTRICAS
-- =========================================================
INSERT INTO public.avaliacoes (
  id,
  paciente_id,
  data_avaliacao,
  peso_kg,
  altura_cm,
  circunferencia_cintura_cm,
  circunferencia_quadril_cm,
  percentual_gordura,
  formula_tmb,
  fator_atividade,
  ajuste_calorico_kcal,
  imc,
  classificacao_imc,
  tmb_kcal,
  get_kcal,
  meta_calorica_kcal,
  meta_proteina_g,
  meta_carboidrato_g,
  meta_gordura_g,
  meta_fibra_g,
  meta_agua_ml,
  observacoes
) VALUES
  -- João — avaliação inicial (histórico)
  (
    '44444444-4444-4444-8444-444444444441',
    '33333333-3333-4333-8333-333333333331',
    '2026-09-10',
    97.00,
    178.00,
    106.00,
    110.00,
    28.8,
    'mifflin_st_jeor',
    1.550,
    -500,
    30.6,
    'Obesidade Grau I',
    1908,
    2957,
    2457,
    194.0,
    245.7,
    77.6,
    34.0,
    3400,
    'Primeira consulta. Relata sedentarismo e sono irregular.'
  ),
  -- João — avaliação atual (usada no plano)
  (
    '44444444-4444-4444-8444-444444444443',
    '33333333-3333-4333-8333-333333333331',
    '2026-11-20',
    92.40,
    178.00,
    102.00,
    108.00,
    26.5,
    'mifflin_st_jeor',
    1.550,
    -500,
    29.2,
    'Sobrepeso',
    1862,
    2886,
    2386,
    184.8,
    245.4,
    73.9,
    33.0,
    3250,
    'Boa adesão à caminhada 3x/semana. Redução de 4,6 kg em 10 semanas.'
  ),
  -- Maria — avaliação inicial (histórico)
  (
    '44444444-4444-4444-8444-444444444442',
    '33333333-3333-4333-8333-333333333332',
    '2026-09-02',
    71.80,
    164.00,
    82.00,
    100.00,
    32.0,
    'mifflin_st_jeor',
    1.375,
    -200,
    26.7,
    'Sobrepeso',
    1382,
    1900,
    1700,
    114.9,
    181.0,
    57.4,
    25.0,
    2500,
    'Queixa de compulsão alimentar noturna. Encaminhada para acompanhamento comportamental.'
  ),
  -- Maria — avaliação atual (usada no plano)
  (
    '44444444-4444-4444-8444-444444444444',
    '33333333-3333-4333-8333-333333333332',
    '2026-11-25',
    68.50,
    164.00,
    78.00,
    98.00,
    30.2,
    'mifflin_st_jeor',
    1.375,
    -200,
    25.5,
    'Sobrepeso',
    1344,
    1848,
    1648,
    109.6,
    179.1,
    54.8,
    25.0,
    2400,
    'Melhora do padrão de sono e redução da compulsão noturna.'
  )
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- 4. PLANO ALIMENTAR — JOÃO SILVA
-- Metas: 2386 kcal | P 184,8 g | C 245,4 g | G 73,9 g | Fibra 33 g
-- Totais dos itens: 1936,0 kcal | P 141,5 g | C 206,8 g | G 61,1 g | Fibra 31,0 g
-- =========================================================
INSERT INTO public.planos_alimentares (
  id,
  paciente_id,
  avaliacao_id,
  titulo,
  descricao,
  status,
  data_inicio,
  data_fim,
  meta_calorica_kcal,
  meta_proteina_g,
  meta_carboidrato_g,
  meta_gordura_g,
  meta_fibra_g,
  total_calorias_kcal,
  total_proteina_g,
  total_carboidrato_g,
  total_gordura_g,
  total_fibra_g,
  orientacoes_gerais,
  gerado_por_ia
) VALUES (
  '55555555-5555-4555-8555-555555555551',
  '33333333-3333-4333-8333-333333333331',
  '44444444-4444-4444-8444-444444444443',
  'Plano Alimentar — Emagrecimento Sustentável',
  'Cardápio de 5 refeições com foco em saciedade, proteína adequada e déficit calórico moderado.',
  'ativo',
  '2026-11-23',
  '2027-02-23',
  2386,
  184.8,
  245.4,
  73.9,
  33.0,
  1936.0,
  141.5,
  206.8,
  61.1,
  31.0,
  'Beba cerca de 3,2 L de água ao longo do dia. Priorize alimentos in natura e evite ultraprocessados. Mantenha a caminhada 3x por semana e durma ao menos 7 horas por noite.',
  FALSE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.refeicoes (id, plano_id, nome, horario, ordem, observacoes) VALUES
  (
    '66666666-6666-4666-8666-666666666601',
    '55555555-5555-4555-8555-555555555551',
    'Café da Manhã',
    '07:30',
    1,
    'Refeição principal do início do dia; não pule.'
  ),
  (
    '66666666-6666-4666-8666-666666666602',
    '55555555-5555-4555-8555-555555555551',
    'Lanche da Manhã',
    '10:00',
    2,
    'Leve e prático para levar ao trabalho.'
  ),
  (
    '66666666-6666-4666-8666-666666666603',
    '55555555-5555-4555-8555-555555555551',
    'Almoço',
    '12:30',
    3,
    'Monte o prato: 1/2 vegetais, 1/4 proteína e 1/4 carboidrato.'
  ),
  (
    '66666666-6666-4666-8666-666666666604',
    '55555555-5555-4555-8555-555555555551',
    'Lanche da Tarde',
    '16:00',
    4,
    'Evita a fome excessiva no jantar.'
  ),
  (
    '66666666-6666-4666-8666-666666666605',
    '55555555-5555-4555-8555-555555555551',
    'Jantar',
    '19:30',
    5,
    'Refeição mais leve, com boa oferta de proteína.'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.refeicao_itens (
  id,
  refeicao_id,
  taco_id,
  alimento_nome,
  categoria_taco,
  quantidade_g,
  medida_caseira,
  calorias_kcal,
  proteina_g,
  carboidrato_g,
  gordura_g,
  fibra_g,
  substituicoes,
  ordem
) VALUES
  -- Café da Manhã
  (
    '77777777-7777-4777-8777-777777777701',
    '66666666-6666-4666-8666-666666666601',
    NULL, 'Pão francês', 'Pães e tubérculos', 50.0, '1 unidade',
    150.0, 4.0, 29.3, 1.6, 1.1,
    '[{"alimento_nome":"Pão de forma integral","quantidade_g":50,"medida_caseira":"2 fatias","motivo_equivalencia":"Carga semelhante de carboidratos"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    '66666666-6666-4666-8666-666666666601',
    NULL, 'Ovo de galinha, inteiro, cozido', 'Carnes e ovos', 100.0, '2 unidades',
    146.0, 13.3, 0.6, 9.5, 0.0,
    '[{"alimento_nome":"Queijo minas frescal","quantidade_g":60,"medida_caseira":"2 fatias","motivo_equivalencia":"Proteína de alto valor biológico"}]'::jsonb,
    2
  ),
  (
    '77777777-7777-4777-8777-777777777703',
    '66666666-6666-4666-8666-666666666601',
    NULL, 'Mamão papaia, cru', 'Frutas', 150.0, '1 fatia média',
    60.0, 0.8, 15.6, 0.2, 1.5,
    '[{"alimento_nome":"Laranja pera, crua","quantidade_g":160,"medida_caseira":"1 unidade","motivo_equivalencia":"Fonte de vitamina C e fibras"}]'::jsonb,
    3
  ),
  (
    '77777777-7777-4777-8777-777777777704',
    '66666666-6666-4666-8666-666666666601',
    NULL, 'Iogurte natural integral', 'Laticínios', 170.0, '1 pote',
    86.7, 7.0, 3.2, 5.1, 0.0,
    '[{"alimento_nome":"Leite desnatado","quantidade_g":200,"medida_caseira":"1 copo","motivo_equivalencia":"Mesma base láctea, menor teor de gordura"}]'::jsonb,
    4
  ),
  -- Lanche da Manhã
  (
    '77777777-7777-4777-8777-777777777705',
    '66666666-6666-4666-8666-666666666602',
    NULL, 'Banana prata, crua', 'Frutas', 100.0, '1 unidade',
    98.0, 1.3, 26.0, 0.1, 2.0,
    '[{"alimento_nome":"Maçã, crua","quantidade_g":130,"medida_caseira":"1 unidade","motivo_equivalencia":"Frutas com teor calórico semelhante"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777706',
    '66666666-6666-4666-8666-666666666602',
    NULL, 'Aveia em flocos, crua', 'Cereais e derivados', 30.0, '2 colheres de sopa',
    118.2, 4.2, 20.0, 2.5, 2.7,
    '[{"alimento_nome":"Granola sem açúcar","quantidade_g":25,"medida_caseira":"2 colheres de sopa","motivo_equivalencia":"Cereal integral com fibras"}]'::jsonb,
    2
  ),
  (
    '77777777-7777-4777-8777-777777777707',
    '66666666-6666-4666-8666-666666666602',
    NULL, 'Castanha-do-pará, crua', 'Gorduras e oleaginosas', 15.0, '3 unidades',
    96.5, 2.2, 2.3, 9.5, 1.1,
    '[{"alimento_nome":"Amêndoas","quantidade_g":18,"medida_caseira":"10 unidades","motivo_equivalencia":"Oleaginosas com gorduras boas"}]'::jsonb,
    3
  ),
  -- Almoço
  (
    '77777777-7777-4777-8777-777777777708',
    '66666666-6666-4666-8666-666666666603',
    NULL, 'Arroz integral, cozido', 'Cereais e derivados', 150.0, '5 colheres de sopa',
    186.0, 3.9, 38.7, 1.5, 4.1,
    '[{"alimento_nome":"Batata-doce, cozida","quantidade_g":130,"medida_caseira":"1 unidade pequena","motivo_equivalencia":"Carboidrato complexo com fibras"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777709',
    '66666666-6666-4666-8666-666666666603',
    NULL, 'Feijão carioca, cozido', 'Leguminosas', 120.0, '1 concha',
    91.2, 5.8, 16.3, 0.6, 10.2,
    '[{"alimento_nome":"Lentilha, cozida","quantidade_g":110,"medida_caseira":"1 concha","motivo_equivalencia":"Leguminosa com fibras e proteína vegetal"}]'::jsonb,
    2
  ),
  (
    '77777777-7777-4777-8777-777777777710',
    '66666666-6666-4666-8666-666666666603',
    NULL, 'Frango, peito, sem pele, grelhado', 'Carnes e ovos', 150.0, '1 filé',
    238.5, 48.0, 0.0, 3.8, 0.0,
    '[{"alimento_nome":"Tilápia, filé, grelhado","quantidade_g":150,"medida_caseira":"1 filé","motivo_equivalencia":"Proteína magra de alto valor biológico"}]'::jsonb,
    3
  ),
  (
    '77777777-7777-4777-8777-777777777711',
    '66666666-6666-4666-8666-666666666603',
    NULL, 'Azeite de oliva, extra virgem', 'Gorduras e oleaginosas', 8.0, '1 colher de chá',
    70.7, 0.0, 0.0, 8.0, 0.0,
    '[{"alimento_nome":"Abacate, cru","quantidade_g":30,"medida_caseira":"2 fatias","motivo_equivalencia":"Fonte de gordura monoinsaturada"}]'::jsonb,
    4
  ),
  (
    '77777777-7777-4777-8777-777777777712',
    '66666666-6666-4666-8666-666666666603',
    NULL, 'Alface crespa, crua', 'Verduras e legumes', 40.0, '3 folhas',
    4.4, 0.5, 0.7, 0.1, 0.7,
    '[{"alimento_nome":"Rúcula, crua","quantidade_g":40,"medida_caseira":"1 punhado","motivo_equivalencia":"Folhosa de baixa caloria"}]'::jsonb,
    5
  ),
  (
    '77777777-7777-4777-8777-777777777713',
    '66666666-6666-4666-8666-666666666603',
    NULL, 'Tomate, cru', 'Verduras e legumes', 60.0, '3 rodelas',
    9.0, 0.7, 1.9, 0.1, 0.7,
    '[{"alimento_nome":"Pepino, cru","quantidade_g":60,"medida_caseira":"6 rodelas","motivo_equivalencia":"Vegetal refrescante de baixa caloria"}]'::jsonb,
    6
  ),
  -- Lanche da Tarde
  (
    '77777777-7777-4777-8777-777777777714',
    '66666666-6666-4666-8666-666666666604',
    NULL, 'Batata-doce, cozida', 'Pães e tubérculos', 120.0, '1 unidade pequena',
    92.4, 0.7, 22.1, 0.1, 2.6,
    '[{"alimento_nome":"Mandioca, cozida","quantidade_g":90,"medida_caseira":"1 pedaço","motivo_equivalencia":"Tubérculo com carboidrato complexo"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777715',
    '66666666-6666-4666-8666-666666666604',
    NULL, 'Queijo minas frescal', 'Laticínios', 40.0, '1 fatia',
    105.6, 7.0, 1.3, 8.1, 0.0,
    '[{"alimento_nome":"Ricota fresca","quantidade_g":50,"medida_caseira":"2 fatias","motivo_equivalencia":"Queijo fresco com menos sódio"}]'::jsonb,
    2
  ),
  -- Jantar
  (
    '77777777-7777-4777-8777-777777777716',
    '66666666-6666-4666-8666-666666666605',
    NULL, 'Arroz integral, cozido', 'Cereais e derivados', 100.0, '3 colheres de sopa',
    124.0, 2.6, 25.8, 1.0, 2.7,
    '[{"alimento_nome":"Quinoa, cozida","quantidade_g":110,"medida_caseira":"3 colheres de sopa","motivo_equivalencia":"Cereal com proteína vegetal"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777717',
    '66666666-6666-4666-8666-666666666605',
    NULL, 'Frango, peito, sem pele, grelhado', 'Carnes e ovos', 120.0, '1 filé pequeno',
    190.8, 38.4, 0.0, 3.0, 0.0,
    '[{"alimento_nome":"Ovo de galinha, cozido","quantidade_g":100,"medida_caseira":"2 unidades","motivo_equivalencia":"Proteína completa de fácil preparo"}]'::jsonb,
    2
  ),
  (
    '77777777-7777-4777-8777-777777777718',
    '66666666-6666-4666-8666-666666666605',
    NULL, 'Abobrinha italiana, refogada', 'Verduras e legumes', 100.0, '3 colheres de sopa',
    15.0, 1.1, 3.0, 0.3, 1.6,
    '[{"alimento_nome":"Brócolis, cozido","quantidade_g":100,"medida_caseira":"1 xícara","motivo_equivalencia":"Vegetal com fibras e baixa caloria"}]'::jsonb,
    3
  ),
  (
    '77777777-7777-4777-8777-777777777719',
    '66666666-6666-4666-8666-666666666605',
    NULL, 'Azeite de oliva, extra virgem', 'Gorduras e oleaginosas', 6.0, '1 colher de chá',
    53.0, 0.0, 0.0, 6.0, 0.0,
    '[{"alimento_nome":"Castanha-do-pará","quantidade_g":8,"medida_caseira":"2 unidades","motivo_equivalencia":"Gorduras boas em porção reduzida"}]'::jsonb,
    4
  )
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- 5. PLANO ALIMENTAR — MARIA OLIVEIRA
-- Metas: 1648 kcal | P 109,6 g | C 179,1 g | G 54,8 g | Fibra 25 g
-- Totais dos itens: 1332,6 kcal | P 95,8 g | C 141,9 g | G 43,7 g | Fibra 21,7 g
-- =========================================================
INSERT INTO public.planos_alimentares (
  id,
  paciente_id,
  avaliacao_id,
  titulo,
  descricao,
  status,
  data_inicio,
  data_fim,
  meta_calorica_kcal,
  meta_proteina_g,
  meta_carboidrato_g,
  meta_gordura_g,
  meta_fibra_g,
  total_calorias_kcal,
  total_proteina_g,
  total_carboidrato_g,
  total_gordura_g,
  total_fibra_g,
  orientacoes_gerais,
  gerado_por_ia
) VALUES (
  '55555555-5555-4555-8555-555555555552',
  '33333333-3333-4333-8333-333333333332',
  '44444444-4444-4444-8444-444444444444',
  'Plano Alimentar — Reeducação Alimentar',
  'Cardápio flexível para rotina corrida, com opções de almoço fora de casa.',
  'ativo',
  '2026-11-26',
  '2027-02-26',
  1648,
  109.6,
  179.1,
  54.8,
  25.0,
  1332.6,
  95.8,
  141.9,
  43.7,
  21.7,
  'Mantenha 2,4 L de água por dia. Faça as refeições sem telas e mastigue devagar. Em restaurantes, prefira grelhados, saladas e porções moderadas de carboidrato.',
  FALSE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.refeicoes (id, plano_id, nome, horario, ordem, observacoes) VALUES
  (
    '66666666-6666-4666-8666-666666666661',
    '55555555-5555-4555-8555-555555555552',
    'Café da Manhã',
    '07:00',
    1,
    'Prepare a aveia na noite anterior para ganhar tempo.'
  ),
  (
    '66666666-6666-4666-8666-666666666662',
    '55555555-5555-4555-8555-555555555552',
    'Lanche da Manhã',
    '10:00',
    2,
    'Fruta + cereal integral para manter a energia.'
  ),
  (
    '66666666-6666-4666-8666-666666666663',
    '55555555-5555-4555-8555-555555555552',
    'Almoço',
    '12:30',
    3,
    'Opção para restaurante: grelhado + salada + arroz integral.'
  ),
  (
    '66666666-6666-4666-8666-666666666664',
    '55555555-5555-4555-8555-555555555552',
    'Lanche da Tarde',
    '16:00',
    4,
    'Evita chegar com muita fome ao jantar.'
  ),
  (
    '66666666-6666-4666-8666-666666666665',
    '55555555-5555-4555-8555-555555555552',
    'Jantar',
    '19:30',
    5,
    'Refeição leve e rica em proteína.'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.refeicao_itens (
  id,
  refeicao_id,
  taco_id,
  alimento_nome,
  categoria_taco,
  quantidade_g,
  medida_caseira,
  calorias_kcal,
  proteina_g,
  carboidrato_g,
  gordura_g,
  fibra_g,
  substituicoes,
  ordem
) VALUES
  -- Café da Manhã
  (
    '77777777-7777-4777-8777-777777777731',
    '66666666-6666-4666-8666-666666666661',
    NULL, 'Pão francês', 'Pães e tubérculos', 40.0, '1 unidade pequena',
    120.0, 3.2, 23.4, 1.2, 0.9,
    '[{"alimento_nome":"Tapioca","quantidade_g":60,"medida_caseira":"1 unidade","motivo_equivalencia":"Carboidrato sem glúten"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777732',
    '66666666-6666-4666-8666-666666666661',
    NULL, 'Ovo de galinha, inteiro, cozido', 'Carnes e ovos', 50.0, '1 unidade',
    73.0, 6.7, 0.3, 4.8, 0.0,
    '[{"alimento_nome":"Queijo minas frescal","quantidade_g":30,"medida_caseira":"1 fatia","motivo_equivalencia":"Proteína de alto valor biológico"}]'::jsonb,
    2
  ),
  (
    '77777777-7777-4777-8777-777777777733',
    '66666666-6666-4666-8666-666666666661',
    NULL, 'Mamão papaia, cru', 'Frutas', 120.0, '1 fatia média',
    48.0, 0.6, 12.5, 0.1, 1.2,
    '[{"alimento_nome":"Melão, cru","quantidade_g":140,"medida_caseira":"1 fatia","motivo_equivalencia":"Fruta refrescante de baixa caloria"}]'::jsonb,
    3
  ),
  (
    '77777777-7777-4777-8777-777777777734',
    '66666666-6666-4666-8666-666666666661',
    NULL, 'Iogurte natural desnatado', 'Laticínios', 170.0, '1 pote',
    69.7, 7.0, 8.0, 1.9, 0.0,
    '[{"alimento_nome":"Leite desnatado","quantidade_g":200,"medida_caseira":"1 copo","motivo_equivalencia":"Mesma base láctea, sem lactose adicional"}]'::jsonb,
    4
  ),
  -- Lanche da Manhã
  (
    '77777777-7777-4777-8777-777777777735',
    '66666666-6666-4666-8666-666666666662',
    NULL, 'Banana prata, crua', 'Frutas', 80.0, '1 unidade pequena',
    78.4, 1.0, 20.8, 0.1, 1.6,
    '[{"alimento_nome":"Maçã, crua","quantidade_g":110,"medida_caseira":"1 unidade","motivo_equivalencia":"Fruta com fibras e baixo índice glicêmico"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777736',
    '66666666-6666-4666-8666-666666666662',
    NULL, 'Aveia em flocos, crua', 'Cereais e derivados', 20.0, '1 colher de sopa',
    78.8, 2.8, 13.3, 1.7, 1.8,
    '[{"alimento_nome":"Granola sem açúcar","quantidade_g":18,"medida_caseira":"1 colher de sopa","motivo_equivalencia":"Cereal integral com fibras"}]'::jsonb,
    2
  ),
  -- Almoço
  (
    '77777777-7777-4777-8777-777777777737',
    '66666666-6666-4666-8666-666666666663',
    NULL, 'Arroz integral, cozido', 'Cereais e derivados', 100.0, '3 colheres de sopa',
    124.0, 2.6, 25.8, 1.0, 2.7,
    '[{"alimento_nome":"Batata-doce, cozida","quantidade_g":90,"medida_caseira":"1 unidade pequena","motivo_equivalencia":"Carboidrato complexo com fibras"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777738',
    '66666666-6666-4666-8666-666666666663',
    NULL, 'Feijão carioca, cozido', 'Leguminosas', 100.0, '1 concha pequena',
    76.0, 4.8, 13.6, 0.5, 8.5,
    '[{"alimento_nome":"Lentilha, cozida","quantidade_g":100,"medida_caseira":"1 concha pequena","motivo_equivalencia":"Leguminosa com fibras e proteína vegetal"}]'::jsonb,
    2
  ),
  (
    '77777777-7777-4777-8777-777777777739',
    '66666666-6666-4666-8666-666666666663',
    NULL, 'Frango, peito, sem pele, grelhado', 'Carnes e ovos', 110.0, '1 filé',
    174.9, 35.2, 0.0, 2.8, 0.0,
    '[{"alimento_nome":"Tilápia, filé, grelhado","quantidade_g":120,"medida_caseira":"1 filé","motivo_equivalencia":"Proteína magra de alto valor biológico"}]'::jsonb,
    3
  ),
  (
    '77777777-7777-4777-8777-777777777740',
    '66666666-6666-4666-8666-666666666663',
    NULL, 'Azeite de oliva, extra virgem', 'Gorduras e oleaginosas', 5.0, '1 colher de chá',
    44.2, 0.0, 0.0, 5.0, 0.0,
    '[{"alimento_nome":"Abacate, cru","quantidade_g":20,"medida_caseira":"1 fatia","motivo_equivalencia":"Fonte de gordura monoinsaturada"}]'::jsonb,
    4
  ),
  (
    '77777777-7777-4777-8777-777777777741',
    '66666666-6666-4666-8666-666666666663',
    NULL, 'Alface crespa, crua', 'Verduras e legumes', 50.0, '4 folhas',
    5.5, 0.7, 0.8, 0.1, 0.9,
    '[{"alimento_nome":"Rúcula, crua","quantidade_g":50,"medida_caseira":"1 punhado","motivo_equivalencia":"Folhosa de baixa caloria"}]'::jsonb,
    5
  ),
  (
    '77777777-7777-4777-8777-777777777742',
    '66666666-6666-4666-8666-666666666663',
    NULL, 'Tomate, cru', 'Verduras e legumes', 50.0, '3 rodelas',
    7.5, 0.6, 1.6, 0.1, 0.6,
    '[{"alimento_nome":"Pepino, cru","quantidade_g":50,"medida_caseira":"5 rodelas","motivo_equivalencia":"Vegetal refrescante de baixa caloria"}]'::jsonb,
    6
  ),
  -- Lanche da Tarde
  (
    '77777777-7777-4777-8777-777777777743',
    '66666666-6666-4666-8666-666666666664',
    NULL, 'Batata-doce, cozida', 'Pães e tubérculos', 100.0, '1 unidade pequena',
    77.0, 0.6, 18.4, 0.1, 2.2,
    '[{"alimento_nome":"Mandioca, cozida","quantidade_g":80,"medida_caseira":"1 pedaço","motivo_equivalencia":"Tubérculo com carboidrato complexo"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777744',
    '66666666-6666-4666-8666-666666666664',
    NULL, 'Queijo minas frescal', 'Laticínios', 30.0, '1 fatia',
    79.2, 5.2, 1.0, 6.1, 0.0,
    '[{"alimento_nome":"Ricota fresca","quantidade_g":40,"medida_caseira":"1 fatia grossa","motivo_equivalencia":"Queijo fresco com menos sódio"}]'::jsonb,
    2
  ),
  -- Jantar
  (
    '77777777-7777-4777-8777-777777777745',
    '66666666-6666-4666-8666-666666666665',
    NULL, 'Salmão, filé, grelhado', 'Carnes e ovos', 100.0, '1 filé',
    229.0, 23.9, 0.0, 14.0, 0.0,
    '[{"alimento_nome":"Sardinha, grelhada","quantidade_g":100,"medida_caseira":"1 filé","motivo_equivalencia":"Peixe rico em ômega-3"}]'::jsonb,
    1
  ),
  (
    '77777777-7777-4777-8777-777777777746',
    '66666666-6666-4666-8666-666666666665',
    NULL, 'Abobrinha italiana, refogada', 'Verduras e legumes', 80.0, '2 colheres de sopa',
    12.0, 0.9, 2.4, 0.2, 1.3,
    '[{"alimento_nome":"Brócolis, cozido","quantidade_g":80,"medida_caseira":"1 xícara pequena","motivo_equivalencia":"Vegetal com fibras e baixa caloria"}]'::jsonb,
    2
  ),
  (
    '77777777-7777-4777-8777-777777777747',
    '66666666-6666-4666-8666-666666666665',
    NULL, 'Azeite de oliva, extra virgem', 'Gorduras e oleaginosas', 4.0, '1 colher de chá',
    35.4, 0.0, 0.0, 4.0, 0.0,
    '[{"alimento_nome":"Castanha-do-pará","quantidade_g":6,"medida_caseira":"1 unidade","motivo_equivalencia":"Gorduras boas em porção reduzida"}]'::jsonb,
    3
  )
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- VERIFICAÇÃO RÁPIDA (opcional)
-- =========================================================
-- SELECT 'perfil' AS tabela, COUNT(*) FROM public.perfil_nutricionista
-- UNION ALL SELECT 'pacientes', COUNT(*) FROM public.pacientes
-- UNION ALL SELECT 'avaliacoes', COUNT(*) FROM public.avaliacoes
-- UNION ALL SELECT 'planos', COUNT(*) FROM public.planos_alimentares
-- UNION ALL SELECT 'refeicoes', COUNT(*) FROM public.refeicoes
-- UNION ALL SELECT 'itens', COUNT(*) FROM public.refeicao_itens;
