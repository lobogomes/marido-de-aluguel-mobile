# Especificação de Requisitos — Plataforma Administrativa (Back-office)

| | |
|---|---|
| **Produto** | Marido de Aluguel — painel dos administradores da empresa |
| **Versão** | 0.1 (rascunho para validação) |
| **Data** | 29/11/2026 |
| **Status** | Em elaboração: depende das decisões da seção 10 e de revisão jurídica e contábil |
| **Documentos relacionados** | [`REQUISITOS.md`](REQUISITOS.md) (3.5 Pagamento, 3.11 Modelo de cobrança), [`ARCHITECTURE.md`](ARCHITECTURE.md) |

Estrutura baseada na ISO/IEC/IEEE 29148 (especificação de requisitos de software). Cada requisito tem identificador, prioridade (**M** = obrigatório no MVP do painel, **S** = desejável, **C** = futuro) e origem.

> **Aviso:** a seção 3 (legislação) é um levantamento técnico para orientar o produto, **não é parecer jurídico nem contábil**. Antes de lançar a cobrança, validar com advogado(a) de direito do consumidor/digital e com contador(a) os pontos marcados com ⚖️.

---

## 1. Introdução

### 1.1 Propósito

Definir o que a plataforma administrativa deve fazer para que a equipe da empresa opere o negócio: acompanhar assinaturas e receita, moderar prestadores, tratar reclamações e reembolsos e manter a conformidade fiscal e de proteção de dados.

### 1.2 Escopo

A plataforma é uma aplicação **web** de uso interno, separada do app de clientes e prestadores, que usa o mesmo backend (Spring Boot) e o mesmo banco.

Dentro do escopo:
- gestão de prestadores, seus serviços e suas assinaturas;
- visão financeira: comissões, taxas de serviço, assinaturas, reembolsos e pendências ("contribuições" de cada prestador para a receita);
- notas fiscais: as que a empresa emite sobre a própria receita e as que os prestadores emitem e cadastram;
- reclamações de clientes (e de prestadores) com ações de resolução;
- auditoria de todas as ações administrativas.

Fora do escopo: ver seção 9.

### 1.3 Definições

| Termo | Significado |
|---|---|
| Admin | Pessoa da empresa com acesso ao painel |
| Prestador | Profissional que oferece serviços no app (pessoa física ou MEI/ME) |
| Comissão | `PLATFORM_COMMISSION_PERCENT` (20%) do preço do serviço, retida via split |
| Taxa de serviço | `CLIENT_SERVICE_FEE` (R$ 0,99) paga pelo cliente em cada agendamento |
| Assinatura | Plano mensal do prestador: Básico R$ 5,99, Destaque R$ 19,99, Premium R$ 29,99 |
| Contribuição | Tudo o que um prestador gerou de receita para a plataforma (comissões + assinaturas) |
| Split | Divisão automática do pagamento no Mercado Pago entre prestador e plataforma |
| NFS-e | Nota Fiscal de Serviço eletrônica (Padrão Nacional, `nfse.gov.br`) |
| Reclamação | Registro de problema aberto por cliente ou prestador, ligado ou não a um agendamento |

### 1.4 Visão geral do documento

Seção 2: análise de mercado e decisão de construir ou comprar. Seção 3: legislação aplicável. Seções 4 a 8: perfis, requisitos funcionais, não funcionais, regras de negócio e integrações. Seções 9 a 12: escopo excluído, questões em aberto, riscos e plano de entrega.

---

## 2. Análise de mercado

### 2.1 Como empresas parecidas cobram e operam

| Empresa | Modelo | O que interessa para nós |
|---|---|---|
| **GetNinjas** (listada na B3) | O profissional compra **créditos/moedas** e gasta para desbloquear pedidos (paga pelo *lead*). Já teve mensalidade de R$ 69–139. Não cobra sobre o serviço fechado; o pagamento acontecia fora da plataforma | Vende créditos **por compra dentro do app** nas lojas. Modelo criticado porque o profissional paga sem garantia de fechar negócio |
| **Triider** (comprada pela MadeiraMadeira em 2025) | **Comissão** sobre o serviço (12% em 2017), pagamento pela plataforma no cartão, serviços de **preço fixo** e por orçamento | Parecido com o nosso modelo. Termos preveem taxa de deslocamento quando o serviço não pode ser feito por culpa do cliente, e prazo de 24 h para contestar a cobrança |
| **iFood / 99Food / Uber** | Comissão + taxa ao consumidor + mensalidade/planos para parceiros | São obrigados a estar no consumidor.gov.br (porte e setor); têm back-offices próprios desenvolvidos internamente |

Nosso modelo (comissão + taxa do cliente + assinatura com planos de destaque) combina os três padrões mais comuns de marketplace de serviços. A assinatura com "impulsionamento" é anúncio pago e precisa ser rotulada como tal para o cliente.

### 2.2 Como startups montam o back-office

O padrão observado é **híbrido**:
1. **Fase inicial:** ferramentas prontas (low-code ou frameworks de painel) apontando para o próprio banco/API, mais serviços SaaS para o que é commodity: emissão de nota, atendimento, relatórios.
2. **Com escala:** o back-office vira produto interno desenvolvido pela própria equipe, porque concentra regras de negócio (reembolso, moderação, antifraude) que nenhuma ferramenta pronta conhece.

Peças de um back-office e opções de mercado:

| Peça | Comprar (SaaS) | Construir / open source | Observação |
|---|---|---|---|
| **Interface do painel** | Retool, Forest Admin | **Refine** (MIT), **React-Admin** (MIT), Appsmith/ToolJet (open source, auto-hospedados) | Retool não exporta código (aprisionamento ao fornecedor) e cobra por usuário; Refine e React-Admin geram código React nosso, mas auth e controle de acesso ficam por nossa conta |
| **Cobrança recorrente** | **Mercado Pago Assinaturas** (já usamos o MP), Asaas, Iugu, Vindi, Pagar.me | — | O MP já está integrado e cancela sozinho após 3 cobranças recusadas. Não faz sentido trocar |
| **Emissão de NFS-e da empresa** | Focus NFe, NFE.io, PlugNotas, eNotas | API pública do Sistema Nacional NFS-e (gratuita, exige certificado digital e mais trabalho) | APIs pagas resolvem certificado, XML, assinatura e PDF; cobram por volume de notas |
| **Atendimento/reclamações** | Zendesk, Freshdesk, Movidesk, Zoho Desk | Chatwoot (open source) ou módulo próprio | Reclamação precisa do contexto do agendamento e de ações (reembolsar, suspender) → núcleo próprio |
| **Relatórios/BI** | Looker Studio, Power BI | **Metabase** (open source) | Leitura em réplica ou visão do banco, sem dados pessoais desnecessários |

### 2.3 Construir ou comprar

| Critério (peso) | Retool (comprar) | Refine/React-Admin + backend próprio | 100% sob medida |
|---|---|---|---|
| Custo inicial (alto) — meta "o mais perto de grátis possível" | Médio (por usuário/mês) | **Baixo** (só desenvolvimento) | Alto |
| Tempo até o MVP (alto) | **Dias** | Semanas | Meses |
| Regras de negócio e segurança no servidor (alto) | Fraco: lógica tende a ir para a ferramenta, com acesso direto ao banco | **Forte**: tudo passa pela API, com `@PreAuthorize` e auditoria | Forte |
| LGPD: dados pessoais saindo para terceiros (alto) | Dados trafegam pelo fornecedor | **Ficam na nossa infraestrutura** | Ficam |
| Aprisionamento ao fornecedor (médio) | Alto | Baixo (código nosso, MIT) | Nenhum |
| Manutenção (médio) | Baixa | Média | Alta |

### 2.4 Recomendação

**Abordagem híbrida:**
1. **Construir** o núcleo: endpoints `/api/admin/**` no backend existente (regras, autorização e auditoria no servidor) e um painel web em **React + Refine** (ou React-Admin) numa pasta `admin/` do repositório. Assinaturas, reembolsos, moderação e reclamações são regra de negócio e precisam ficar no nosso código.
2. **Comprar** o que é commodity:
   - cobrança recorrente: Mercado Pago Assinaturas, já decidido;
   - emissão de NFS-e da empresa: API de terceiro (Focus NFe ou similar), atrás de uma interface `InvoiceIssuer` para poder trocar;
   - e-mail transacional: já previsto na 3.7.
3. **Adiar** helpdesk SaaS e BI: no início, um módulo próprio e simples de reclamações e os relatórios do próprio painel. Com volume, avaliar Freshdesk/Zendesk (integrados por API) e Metabase.

**Por que não só Retool:** é a opção mais rápida, mas coloca acesso direto ao banco e regras sensíveis (estorno, suspensão) numa ferramenta de terceiro, tem custo por usuário e não exporta código. Pode servir como **ferramenta provisória** de leitura enquanto o painel não fica pronto, desde que em modo só leitura e sem dados pessoais.

---

## 3. Legislação e conformidade

| # | Norma | O que exige | Impacto no produto |
|---|---|---|---|
| L1 | **CDC — Lei 8.078/1990** | Informação clara de preço e condições (art. 6º, III, e art. 31); cláusulas abusivas são nulas (art. 51); cobrança indevida devolvida **em dobro** (art. 42, par. único); arrependimento em **7 dias** na contratação fora do estabelecimento (art. 49) | Mostrar preço, taxa e total antes de pagar. Política de cancelamento clara e proporcional. ⚖️ Conciliar a regra de "1 h antes" com o art. 49 |
| L2 | **Decreto 7.962/2013** (comércio eletrônico) | Identificação da empresa (razão social, CNPJ, endereço) no app/site; resumo do contrato antes de contratar; confirmação imediata da contratação; arrependimento pela **mesma ferramenta** usada para contratar; comunicar o estorno à operadora do cartão; atendimento eletrônico | Cancelar agendamento e assinatura **dentro do app**. Rodapé/tela "Sobre" com CNPJ. Registro de cada estorno comunicado ao MP |
| L3 | **Renovação automática** (CDC + entendimento do Idec/Procons) | Renovação só com consentimento explícito e informação prévia; cancelamento tão fácil quanto a contratação | Aceite explícito da recorrência; aviso antes da renovação; cancelamento sem retenção forçada. ⚖️ Acompanhar o projeto de lei sobre renovação automática em tramitação na Câmara |
| L4 | **Assinatura do prestador e CDC** | Prestador autônomo/MEI pode ser tratado como consumidor quando vulnerável (teoria finalista mitigada, STJ) | Aplicar à assinatura do prestador as mesmas garantias do consumidor (informação, cancelamento fácil, sem multa). ⚖️ |
| L5 | **LGPD — Lei 13.709/2018** | Base legal para cada tratamento; registro das operações (art. 37); encarregado/canal do titular (art. 41); segurança (art. 46); comunicar incidentes à ANPD e aos titulares (art. 48); direitos do titular (art. 18) | Acesso do admin por função e mínimo necessário; dados mascarados por padrão; trilha de auditoria; atendimento a pedidos do titular pelo painel. Agente de pequeno porte tem regras simplificadas (Res. CD/ANPD nº 2/2022), mas continua obrigado a ter canal com o titular |
| L6 | **Marco Civil — Lei 12.965/2014, art. 15** | Provedor de aplicação com fins econômicos guarda **registros de acesso** (IP, data e hora) por **6 meses**, em sigilo | Retenção de logs de acesso do app e do painel por no mínimo 6 meses, com acesso restrito |
| L7 | **NFS-e Padrão Nacional** (LC 214/2025; Res. CGSN 169/2022 e seguintes) | MEI emite NFS-e no Padrão Nacional desde 09/2023; municípios obrigados a aderir desde 01/2026; ME/EPP do Simples em 2026 (setembro ou novembro, conforme a resolução vigente) | A **empresa** emite NFS-e sobre a própria receita: comissão, taxa e assinatura. O **prestador** emite a nota do serviço ao cliente. ⚖️ Contador define códigos de serviço e regime |
| L8 | **Reforma tributária — LC 214/2025, art. 22** (alterada pela LC 227/2026; Decreto 12.955/2026 e Res. CGIBS 6/2026) | **Plataforma digital** que controla cobrança, pagamento ou condições da operação responde pelo IBS/CBS de forma **solidária** quando o fornecedor nacional não informa os dados ou não emite o documento fiscal; inscrição da plataforma no cadastro do IBS/CBS | Nós controlamos pagamento e condições → somos plataforma digital para a lei. Motivo forte para **registrar a NFS-e de cada serviço** (chave de acesso) e os dados fiscais do prestador. ⚖️ Avaliar cronograma da transição (2026 teste; 2027 em diante) |
| L9 | **Guarda de documentos fiscais** (CTN, arts. 173 e 174) | Prazo decadencial/prescricional de 5 anos | Notas, pagamentos e repasses guardados por **5 anos** completos (contados do exercício seguinte); não apagar na exclusão de conta (anonimizar o resto) |
| L10 | **Arranjo de pagamentos (Bacen)** | Quem recebe e repassa dinheiro de terceiros pode ser enquadrado como subcredenciador/instituição de pagamento | Manter o **split do Mercado Pago**: o dinheiro do prestador nunca passa pela conta da empresa. Não reter valores dos prestadores sem orientação jurídica |
| L11 | **consumidor.gov.br** (Portarias Senacon 15/2020 e 12/2021) | Obrigatório para grandes empresas (faturamento ≥ R$ 100 mi) e certos setores (marketplaces, delivery, transporte) e para as mais reclamadas | Não obrigatório no lançamento, mas **recomendado**. O painel deve permitir registrar reclamações vindas de fora (consumidor.gov.br, Procon, Reclame Aqui) |
| L12 | **Lojas de aplicativo** (App Store / Google Play) | Conteúdo/recurso digital desbloqueado no app tende a exigir compra dentro do app (taxa de 15–30%); serviço físico prestado fora do app pode usar outro meio de pagamento | ⚖️ Verificar se a assinatura de visibilidade do prestador pode ser cobrada pelo Mercado Pago no app ou se precisa ser vendida pela web. Afeta a receita |
| L13 | **Anúncio pago** (CDC art. 36 e Código do CONAR) | Publicidade deve ser identificável como tal | Perfis impulsionados (Destaque/Premium) com selo "Patrocinado" ou equivalente |

---

## 4. Partes interessadas e perfis de acesso

| Perfil | Quem | Pode | Não pode |
|---|---|---|---|
| `ADMIN_OWNER` | Dona do produto | Tudo, inclusive gerir admins e ver a configuração de valores | — |
| `ADMIN_FINANCE` | Financeiro/contabilidade | Assinaturas, receitas, repasses, reembolsos (até limite), notas fiscais, relatórios | Moderar prestadores, ver conversa de reclamações sem vínculo financeiro |
| `ADMIN_SUPPORT` | Atendimento | Reclamações, consultar agendamentos e usuários (dados mascarados), propor reembolso | Aprovar reembolso acima do limite, exportar dados, ver dados fiscais completos |
| `ADMIN_MODERATION` | Qualidade/compliance | Aprovar, suspender e banir prestadores; ocultar avaliações e serviços | Financeiro |
| `ADMIN_VIEWER` | Investidores, analistas | Painéis com números agregados, sem dados pessoais | Qualquer alteração |

Outras partes interessadas: clientes e prestadores (titulares dos dados e afetados pelas decisões), Mercado Pago, prefeituras/Receita (documentos fiscais), ANPD, Procons/Senacon.

---

## 5. Requisitos funcionais

### 5.1 Acesso e segurança

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-001 | O admin entra pelo mesmo Authorization Server (OAuth2 + PKCE), com papel `ADMIN_*` no token; contas de admin são criadas só por `ADMIN_OWNER` (não existe cadastro público) | M | Segurança |
| RF-ADM-002 | **MFA obrigatório** (TOTP) para todo admin | M | L5 |
| RF-ADM-003 | Sessão do painel expira após 30 min sem uso; o admin pode encerrar as próprias sessões | M | L5 |
| RF-ADM-004 | `ADMIN_OWNER` cria, altera o perfil e desativa admins; desativar revoga todas as sessões na hora | M | L5 |

### 5.2 Visão geral (dashboard)

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-010 | Indicadores do período (dia, mês, intervalo): receita total separada em comissões, taxas de serviço e assinaturas; volume transacionado (GMV); número de agendamentos por status; prestadores ativos por plano; novas assinaturas, cancelamentos e taxa de cancelamento (*churn*); reembolsos; reclamações abertas e tempo médio de resolução | M | Negócio |
| RF-ADM-011 | Gráfico de evolução mensal de receita e de assinaturas ativas | S | Negócio |
| RF-ADM-012 | Exportar os indicadores em CSV, sem dados pessoais | S | Negócio |

### 5.3 Prestadores

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-020 | Listar prestadores com filtros: status (ativo, sem assinatura, sem conta MP, suspenso, banido), plano, categoria, cidade, nota, data de cadastro; busca por nome, e-mail ou CPF/CNPJ | M | Pedido |
| RF-ADM-021 | Ficha do prestador: dados cadastrais (mascarados conforme o perfil), dados fiscais (CPF/CNPJ, MEI), conta MP conectada (sim/não, sem tokens), serviços e preços, plano e histórico da assinatura, agendamentos, avaliações, reclamações, notas fiscais e contribuição acumulada | M | Pedido |
| RF-ADM-022 | **Suspender** (sai da busca, mantém os agendamentos já pagos) e **banir** (sai da busca; agendamentos futuros cancelados com reembolso total), sempre com motivo obrigatório; o prestador é avisado por e-mail | M | Moderação |
| RF-ADM-023 | Ocultar um serviço ou uma avaliação que viole os Termos, com motivo | S | Moderação |
| RF-ADM-024 | Ver os serviços de todos os prestadores, com filtro por categoria e faixa de preço, para identificar preços abusivos ou serviços proibidos | S | Pedido |
| RF-ADM-025 | Verificação de identidade do prestador (documento + selfie) antes de ficar ativo | C | Segurança do cliente |

### 5.4 Assinaturas

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-030 | Listar assinaturas com filtros: plano, status (`ACTIVE`, `PAST_DUE`, `CANCELLED_PENDING_END`, `CANCELLED`), data de início, próxima cobrança | M | Pedido |
| RF-ADM-031 | Detalhe: histórico de cobranças (aprovadas, recusadas, tentativas), trocas de plano, cancelamento (quem, quando, motivo informado) e link para a assinatura no Mercado Pago | M | Pedido |
| RF-ADM-032 | Cancelar a assinatura de um prestador (ex.: banimento), com motivo; o cancelamento é feito no Mercado Pago pela API | M | Pedido |
| RF-ADM-033 | Conceder **cortesia** (meses grátis ou plano superior por tempo limitado), com motivo e validade; a cortesia aparece separada na receita | S | Negócio |
| RF-ADM-034 | Ver os planos vigentes e seus preços (lidos das variáveis de ambiente). **Somente leitura**: o painel não altera preço, comissão nem taxa | M | Pedido (valores só pela dona) |
| RF-ADM-035 | Relatório de inadimplência: assinaturas `PAST_DUE` e prestadores que saíram da busca por falta de pagamento | S | Negócio |
| RF-ADM-036 | Fluxo de **reajuste de preço**: listar assinantes afetados, disparar o aviso prévio e registrar a data de efeito; atualizar as assinaturas no MP só após o prazo | C | L1, L3 |

### 5.5 Agendamentos e financeiro (contribuições)

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-040 | Consultar qualquer agendamento: partes, serviço, valores retratados na compra (preço, taxa, comissão, total), pagamento, status e linha do tempo | M | Suporte |
| RF-ADM-041 | **Contribuição por prestador**: comissões + assinaturas no período, GMV, número de serviços e reembolsos; ranking | M | Pedido |
| RF-ADM-042 | Conciliação com o Mercado Pago: comparar os pagamentos e assinaturas do nosso banco com os do MP e listar divergências | S | Financeiro |
| RF-ADM-043 | **Pendências de reembolso** (`refund_debts`): valores que o prestador deve porque não tinha saldo no estorno; marcar como quitado com comprovante | M | REQUISITOS 3.11.4 |
| RF-ADM-044 | Chargebacks: lista, prazo de defesa, anexar evidências, resultado | S | REQUISITOS 3.11.4 |
| RF-ADM-045 | Exportar movimentação financeira para a contabilidade (CSV) por período | M | L7, L9 |

### 5.6 Reembolsos

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-050 | Fazer reembolso total ou parcial de um agendamento pelo MP, com motivo obrigatório e ligação com a reclamação (se houver) | M | Suporte |
| RF-ADM-051 | **Dupla aprovação**: suporte propõe, financeiro ou dona aprova acima do limite `ADMIN_REFUND_APPROVAL_LIMIT` (variável de ambiente) | M | Antifraude |
| RF-ADM-052 | Reembolso fora da política (ex.: cancelamento com menos de 1 h) só por `ADMIN_FINANCE`/`ADMIN_OWNER`, com justificativa | M | REQUISITOS 3.11.6 |

### 5.7 Notas fiscais

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-060 | **Notas da empresa:** emitir NFS-e sobre a receita da plataforma (comissão + taxa de cada agendamento; cada cobrança de assinatura) pela API do emissor; agrupamento (por transação ou mensal por tomador) a definir com o contador | M | L7 |
| RF-ADM-061 | Listar as notas emitidas com status (processando, autorizada, rejeitada, cancelada), número, chave, PDF/XML; reenviar as rejeitadas; cancelar dentro do prazo legal | M | Pedido |
| RF-ADM-062 | **Notas dos prestadores:** o prestador informa no app a **chave de acesso** da NFS-e de cada serviço concluído (ou envia o PDF); o painel lista por status: pendente, enviada, validada, divergente | M | Pedido, L8 |
| RF-ADM-063 | Validar automaticamente a chave da nota do prestador no Sistema Nacional NFS-e (existe, CNPJ/CPF do emissor bate, valor bate com o serviço) | S | L8 |
| RF-ADM-064 | Relatório de prestadores com serviços sem nota após X dias; envio de lembrete | S | L8 |
| RF-ADM-065 | Guardar notas e XMLs por no mínimo 5 anos, mesmo após exclusão da conta | M | L9 |

### 5.8 Reclamações

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-070 | Cliente e prestador abrem reclamação **pelo app** (ligada a um agendamento ou geral): categoria (cobrança, não comparecimento, qualidade, conduta, dano, outros), descrição e fotos | M | Pedido, L2 |
| RF-ADM-071 | Fila de reclamações com filtros (status, categoria, prioridade, responsável, prazo) e SLA visível; status `ABERTA` → `EM_ANÁLISE` → `AGUARDANDO_PARTE` → `RESOLVIDA` / `IMPROCEDENTE` | M | Pedido |
| RF-ADM-072 | Atribuir a um admin; conversa com as partes pelo painel (mensagens chegam por push/e-mail e aparecem no app); notas internas que as partes não veem | M | Pedido |
| RF-ADM-073 | Ações a partir da reclamação: reembolsar (5.6), suspender prestador (5.3), ocultar avaliação; cada ação fica registrada na reclamação | M | Pedido |
| RF-ADM-074 | Registrar reclamações de **canais externos** (consumidor.gov.br, Procon, Reclame Aqui, e-mail) com origem, protocolo e prazo de resposta | S | L11 |
| RF-ADM-075 | Indicadores: volume por categoria, por prestador, tempo de primeira resposta e de resolução | S | Negócio |
| RF-ADM-076 | Integração com helpdesk externo (Zendesk/Freshdesk) por API | C | Seção 2.4 |

### 5.9 Usuários e LGPD

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-080 | Consultar cliente (dados mascarados por padrão; mostrar o dado completo exige clique com motivo, que fica auditado) | M | L5 |
| RF-ADM-081 | Atender pedidos do titular: exportar os dados de uma pessoa (portabilidade/acesso) e acompanhar exclusões feitas pelo app | S | L5 |
| RF-ADM-082 | Registrar e acompanhar incidentes de segurança (o que aconteceu, dados afetados, data da comunicação à ANPD e aos titulares) | S | L5 |

### 5.10 Auditoria

| ID | Requisito | Prior. | Origem |
|---|---|---|---|
| RF-ADM-090 | Toda ação de escrita e toda visualização de dado pessoal completo grava um registro: quem, quando, IP, ação, alvo, antes/depois, motivo | M | L5, L6 |
| RF-ADM-091 | Registros de auditoria são **só de inclusão** (sem editar/apagar pelo sistema) e consultáveis por `ADMIN_OWNER` | M | L5 |

---

## 6. Requisitos não funcionais

| ID | Categoria | Requisito |
|---|---|---|
| RNF-ADM-01 | Segurança | Rotas `/api/admin/**` exigem papel `ADMIN_*` e o escopo certo (`@PreAuthorize`); o painel nunca acessa o banco direto |
| RNF-ADM-02 | Segurança | Painel em domínio próprio (ex.: `admin.<domínio>`), só HTTPS, cabeçalhos CSP/HSTS; opcionalmente restrito por IP/VPN |
| RNF-ADM-03 | Segurança | Tokens do Mercado Pago, certificados e chaves nunca aparecem no painel nem em exportações |
| RNF-ADM-04 | Privacidade | Dados pessoais mascarados por padrão (CPF `***.456.789-**`, telefone, e-mail); exportações sem dados pessoais, salvo `ADMIN_OWNER` com motivo |
| RNF-ADM-05 | Retenção | Logs de acesso ≥ 6 meses (L6); documentos fiscais e financeiros ≥ 5 anos (L9); auditoria ≥ 5 anos |
| RNF-ADM-06 | Desempenho | Listas paginadas no servidor; abrir uma ficha em menos de 2 s com 100 mil agendamentos |
| RNF-ADM-07 | Disponibilidade | Falha do painel não afeta o app; webhooks e jobs continuam no backend |
| RNF-ADM-08 | Usabilidade | Web responsiva (desktop primeiro, funcional no celular); toda mensagem em **português** (regra do CLAUDE.md) |
| RNF-ADM-09 | Manutenção | Mesma regra de testes do projeto: cada funcionalidade entra com testes unitários (JUnit 5 + MockK; Jest no painel) |
| RNF-ADM-10 | Custo | Hospedagem do painel como site estático (custo próximo de zero); serviços pagos só por volume (emissor de NFS-e) |

---

## 7. Regras de negócio

| ID | Regra |
|---|---|
| RN-01 | Comissão, taxa do cliente e preço dos planos vêm **só** das variáveis de ambiente (REQUISITOS 3.11.1). O painel mostra, não altera |
| RN-02 | Cada agendamento guarda os valores da hora da compra; relatórios usam os valores guardados, nunca os atuais |
| RN-03 | Prestador aparece na busca se, e somente se: assinatura ativa (inclusive `CANCELLED_PENDING_END` até o fim do período) **e** conta MP conectada **e** não suspenso/banido |
| RN-04 | Banimento cancela os agendamentos futuros com reembolso total ao cliente e cancela a assinatura sem cobrança proporcional |
| RN-05 | Reembolso acima de `ADMIN_REFUND_APPROVAL_LIMIT` ou fora da política exige aprovação de `ADMIN_FINANCE`/`ADMIN_OWNER` diferente de quem propôs |
| RN-06 | Nenhum dado fiscal ou financeiro é apagado na exclusão de conta: é anonimizado onde a lei permitir e guardado pelo prazo legal |
| RN-07 | Cortesias de assinatura têm validade e não geram nota fiscal (sem receita) |

---

## 8. Interfaces externas

| Sistema | Uso | Observação |
|---|---|---|
| Mercado Pago — Pagamentos/Orders | Consultar, estornar e conciliar pagamentos | Estorno no split é proporcional; sem saldo do prestador, a plataforma devolve só a parte dela |
| Mercado Pago — Assinaturas (`/preapproval`, `/preapproval_plan`) | Consultar, cancelar e conciliar assinaturas | Cancelamento automático após 3 cobranças recusadas |
| Emissor de NFS-e (Focus NFe ou similar) | Emitir/cancelar notas da empresa | Interface `InvoiceIssuer`; requer certificado digital A1 da empresa |
| Sistema Nacional NFS-e | Validar chaves das notas dos prestadores | Verificar a API de consulta pública disponível |
| E-mail / push (REQUISITOS 3.7) | Avisos a prestadores e clientes | Reaproveitar o `NotificationService` |

---

## 9. Fora do escopo (desta versão)

- Alterar comissão, taxa ou preço dos planos pelo painel (decisão: só por variável de ambiente).
- Antifraude automatizado e análise de risco.
- Chat em tempo real com clientes (o atendimento é por reclamação/mensagens).
- Aplicativo móvel do painel.
- Pagamento a prestadores fora do split do Mercado Pago.

---

## 10. Questões em aberto

| # | Pergunta | Quem decide |
|---|---|---|
| Q1 | Regime tributário da empresa e códigos de serviço da NFS-e para comissão, taxa e assinatura | Contador(a) ⚖️ |
| Q2 | Obrigar o prestador a cadastrar a NFS-e de cada serviço? O que acontece se não cadastrar (lembrete, suspensão)? Prestador pessoa física sem MEI pode atuar? | Produto + contador(a) ⚖️ |
| Q3 | Assinatura de visibilidade pode ser cobrada pelo Mercado Pago dentro do app ou precisa de compra no app / venda pela web? | Produto + jurídico ⚖️ |
| Q4 | Regra de cancelamento com menos de 1 h e no-show (REQUISITOS 3.11.6) e como conciliar com o art. 49 do CDC | Produto + jurídico ⚖️ |
| Q5 | SLA de resposta das reclamações (sugestão: 1ª resposta em 1 dia útil, solução em 10 dias, alinhado ao prazo do consumidor.gov.br) | Produto |
| Q6 | Valor de `ADMIN_REFUND_APPROVAL_LIMIT` | Dona do produto |
| Q7 | Quem vai operar o painel no lançamento (quantas pessoas, quais perfis)? | Dona do produto |
| Q8 | Aderir ao consumidor.gov.br voluntariamente já no lançamento? | Produto |

---

## 11. Riscos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Lojas exigirem compra no app para a assinatura (taxa de 15–30%) | Média | Alto | Resolver Q3 antes de implementar; preço pensado com a taxa; venda pela web se permitido |
| Responsabilidade solidária por IBS/CBS quando o prestador não emite nota (LC 214, art. 22) | Média | Alto | RF-ADM-062 a 064; orientação contábil; Termos de Uso com obrigação fiscal do prestador |
| Prestador sem saldo para estorno | Média | Médio | `refund_debts` (RF-ADM-043); avaliar liberação do dinheiro após a conclusão com o MP |
| Vazamento de dados pelo painel | Baixa | Alto | MFA, perfis mínimos, mascaramento, auditoria, sem acesso direto ao banco |
| Política de cancelamento considerada abusiva | Média | Médio | Revisão jurídica; reembolso total em caso de dúvida; texto claro antes da compra |
| Escopo do painel crescer antes do produto validar | Alta | Médio | Entregar por fases (seção 12); começar só com o obrigatório |

---

## 12. Plano de entrega sugerido

| Fase | Conteúdo | Requisitos |
|---|---|---|
| **F0 — antes do lançamento da cobrança** | Acesso com MFA e perfis; prestadores (lista, ficha, suspender/banir); assinaturas (lista, detalhe, cancelar, ver planos); agendamentos; reembolso com aprovação; reclamações básicas; auditoria | RF-ADM-001–004, 020–022, 030–032, 034, 040, 043, 050–052, 070–073, 090–091 |
| **F1 — primeiros meses** | Dashboard; contribuição por prestador; exportação contábil; NFS-e da empresa; cadastro de notas dos prestadores | RF-ADM-010, 041, 045, 060–062, 065 |
| **F2 — com volume** | Conciliação MP; chargebacks; cortesias; inadimplência; validação automática de notas; reclamações externas; indicadores; LGPD no painel | RF-ADM-011, 012, 023, 024, 033, 035, 042, 044, 063, 064, 074, 075, 080–082 |
| **F3 — escala** | Helpdesk externo; verificação de identidade; fluxo de reajuste | RF-ADM-025, 036, 076 |

---

## Fontes

Mercado e ferramentas:
- [GetNinjas: modelo de negócio (Monitor Mercantil)](https://monitormercantil.com.br/getninjas-ninj3-modelo-de-negocio-operacao-e-perspectivas/) · [Startupi](https://startupi.com.br/os-desafios-da-getninjas-para-se-tornar-o-mercadolivre-de-servicos/) · [Tecnoblog](https://tecnoblog.net/responde/como-funciona-o-getninjas/) · [App Store — GetNinjas para Profissional](https://apps.apple.com/BR/app/id969564418) · [DIEESE/RCT](https://rct.dieese.org.br/index.php/rct/article/download/314/pdf/937)
- [Triider: comissão (Jornal do Comércio, 2017)](https://www.jornaldocomercio.com/2017/11/ge/noticias/599181-tinder-dos-servicos-une-profissionais-e-consumidores.html) · [App Store — Triider](https://apps.apple.com/br/app/triider-contrate-servi%C3%A7os/id1455511915)
- [Refine vs Retool](https://refine.dev/blog/retool-vs-refine/) · [React-Admin vs Refine (Marmelab)](https://marmelab.com/blog/2023/07/04/react-admin-vs-refine) · [Comparativo de painéis (Retool)](https://retool.com/blog/admin-panel-comparison)
- [Mercado Pago — API de Assinaturas](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/overview) · [Pagamentos autorizados/recusados](https://www.mercadopago.com.br/developers/pt/docs/subscriptions/integration-configuration/subscription-no-associated-plan/authorized-payments) · [Split marketplace](https://www.mercadopago.com.br/developers/en/docs/split-payments/split-1-1/integration-configuration/integrate-marketplace) · [Reembolso de order](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api/split-payments-1n/refund-order/post)
- [Focus NFe — NFS-e Nacional](https://focusnfe.com.br/produtos/nfse-nacional/) · [NFE.io — API de NFS-e](https://nfe.io/blog/integracao/api-de-nfs-e-o-desafio-de-emitir-notas-em-diferentes-prefeituras-e-como-resolver/) · [Manual da API do Sistema Nacional NFS-e](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/manual-contribuintes-emissor-publico-api-sistema-nacional-nfs-e-v1-2-out2025.pdf/@@download/file)

Legislação:
- [Decreto 7.962/2013 (Planalto)](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm)
- [Idec — renovação automática](https://www.idec.org.br/em-acao/em-foco/renovacao-automatica-de-assinaturas-e-considerada-pratica-abusiva) · [Mercado Pago — avisar renovação automática](https://www.mercadopago.com.br/blog/notificar-clientes-renovacao-automatica)
- [LC 214/2025, art. 22 — responsabilidade das plataformas (Conjur)](https://conjur.com.br/2025-dez-29/responsabilidade-tributaria-das-plataformas-digitais-na-reforma/) · [Systax](https://www.systax.com.br/artigos-e-novidades/como-a-reforma-tributaria-muda-a-responsabilidade-de-marketplaces-e-plataformas-digitais/) · [Pallotta Martins](https://pallottamartins.com.br/2025/10/29/lc-214-2025-plataformas-digitais-arrecadacao-tributaria/)
- [NFS-e Padrão Nacional (Conta Azul)](https://contaazul.com/blog/nfse-padrao-nacional/) · [Simples Nacional: NFS-e Nacional (LegisWeb)](https://www.legisweb.com.br/noticia/?id=34185)
- [consumidor.gov.br — Portaria Senacon (Mattos Filho)](https://www.mattosfilho.com.br/unico/portaria-senacon-cadastro-fornecedores/) · [Portaria 15/2020 (Migalhas)](https://www.migalhas.com.br/depeso/325173/portaria-15-20-determina-cadastro-de-empresas-na-plataforma-consumidor-gov-br)
- Textos legais a conferir na fonte oficial: CDC (Lei 8.078/1990), LGPD (Lei 13.709/2018), Marco Civil (Lei 12.965/2014), CTN (Lei 5.172/1966), LC 214/2025 e LC 227/2026 em planalto.gov.br.
