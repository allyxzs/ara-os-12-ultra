<div align="center">
  <img src="public/favicon.png" alt="Símbolo Ara OS 12 ULTRA em PNG transparente" width="96" />

  <h2>Ara OS 12 ULTRA</h2>

  <h1>Uma equipe de inteligências.<br/>Um universo de possibilidades.</h1>

  <p>Converse, conecte especialistas, construa ideias e dê forma à sua imaginação.<br/>Um workspace pessoal de IA, redesenhado para ir além.</p>

  <p><strong>12.2.1 · ULTRA EDITION</strong> &nbsp; / &nbsp; 20 agentes &nbsp; / &nbsp; Next.js + React + TypeScript</p>

  <p><a href="#o-workspace">Conheça o workspace</a> · <a href="#começar">Começar</a> · <a href="#conectar-inteligência">Conectar inteligência</a> · <a href="ARCHITECTURE.md">Arquitetura</a></p>
</div>

![Visão geral real do Ara OS 12 ULTRA](docs/media/overview.png)

## Correção na 12.2.1

**Identidade sem fundo, em qualquer paleta.** A logo e o favicon agora possuem transparência real no canal alpha. O contêiner preto da logo foi removido, e o wordmark alterna automaticamente entre preto e branco conforme a cor efetiva do menu lateral — inclusive nas cores personalizadas.

O favicon usa o “A” com contorno claro, sem placa ou quadrado de fundo. Os endereços dos assets incluem a versão para renovar o cache dos navegadores. Todas as funções e preferências da 12.2.0 continuam disponíveis.

![Tema claro com a logo sem fundo](docs/media/light.png)

## Novo na 12.2.0

**Preto puro. Cores suas. Uma equipe maior.** A edição 12.2.0 traz o modo ALL BLACK, um editor de aparência completo e seis novos especialistas ARA. Na 12.2.1, a identidade fornecida foi adaptada para PNG com fundo transparente.

![ALL BLACK: superfícies em preto puro](docs/media/all-black.png)

### Sua interface, detalhe por detalhe

Em **Aparência**, ajuste 34 cores: fundos, menu, barra superior, painéis, cartões, textos, bordas, botões, foco, campos, mensagens, código, estados e orbe. Os 20 agentes também têm cores individuais; agentes personalizados aparecem no mesmo editor.

Escolha **Ultra Violet, ALL BLACK, Paper, Ocean, Forest ou Ember**, use o seletor visual ou informe um HEX. Cada modo mantém seus próprios ajustes. A prévia muda imediatamente, com indicadores de contraste, restauração por cor ou por modo e paletas exportáveis em JSON. O backup completo preserva as três paletas.

![Editor de cores com a paleta Ocean](docs/media/custom-colors.png)

As paletas personalizam a interface; as imagens da galeria e as miniaturas de estilos preservam suas cores originais. A logo adapta seu contraste à cor do menu. Trocar de modo mantém os ajustes; aplicar uma paleta pronta substitui as cores do modo correspondente. Backups ULTRA anteriores continuam compatíveis e recebem a aparência padrão.

## O workspace

<table>
<tr><td width="50%"><h3>✦ Converse com uma equipe</h3><p>Um objetivo, diferentes perspectivas. Archon planeja, especialistas trabalham em paralelo, Veritas revisa e Cortex consolida a resposta.</p></td><td><h3>◈ Crie com Vinta</h3><p>Geração de imagens por IA, formatos e transparência. Ou explore composições procedurais locais, com seed reproduzível e sem consumo de API.</p></td></tr>
<tr><td><h3>◎ Leve seu contexto</h3><p>Notas editáveis, referências, fixação e busca por palavras-chave. Você decide se a memória participa das próximas conversas.</p></td><td><h3>↗ Conecte seus modelos</h3><p>OpenAI, Anthropic, Gemini, Ollama, APIs compatíveis e um adaptador para seus próprios agentes remotos.</p></td></tr>
</table>

### Um passeio pela ULTRA

![Tour com capturas reais do workspace](docs/media/ultra-tour.gif)

_O tour reúne telas reais da aplicação. A conversa mostrada usa o modo demonstração, e os estudos do estúdio são arte procedural local._

### Uma interface que acompanha seu ritmo

- Modos **Escuro, Claro e ALL BLACK**, layout responsivo e fonte servida localmente.
- **34 cores independentes**, cores por agente, seis paletas prontas e importação/exportação JSON.
- Paleta de comandos com **Ctrl/Cmd + K**.
- **Enter** envia; **Shift + Enter** cria uma nova linha.
- Anexos de texto, Markdown com tabelas e blocos de código, copiar e exportar conversa.
- Até 50 conversas, 100 notas e 30 execuções no histórico local.
- Backup JSON validado; galeria independente em IndexedDB.

<table>
<tr><td width="74%"><img src="docs/media/light.png" alt="Tema claro" /></td><td><img src="docs/media/mobile.png" alt="Interface mobile" /></td></tr>
</table>

## Um ecossistema de especialistas

![Ecossistema de agentes](docs/media/ecosystem.png)

| Agente       | Especialidade               | Papel na equipe                                  |
| ------------ | --------------------------- | ------------------------------------------------ |
| **Archon**   | Orquestração                | Plano, escopo e critérios de aceitação           |
| **Cortex**   | Síntese                     | Resposta final e conexão entre entregas          |
| **Kernelis** | Engenharia                  | Arquitetura, APIs, código e testes propostos     |
| **Lumeta**   | Interface e UX              | Fluxos, acessibilidade e componentes             |
| **Vinta**    | Direção de arte             | Conceitos visuais e prompts                      |
| **Morvat**   | Criatividade                | Ideias, narrativas e alternativas                |
| **Noetra**   | Análise                     | Hipóteses, decisões e justificativas resumidas   |
| **Atlas**    | Conhecimento                | Organização do contexto e lacunas                |
| **Mnemos**   | Memória                     | Relação entre notas e objetivo                   |
| **Veritas**  | Qualidade                   | Revisão de consistência e critérios              |
| **Janus**    | Contrapontos                | Trade-offs e casos de borda                      |
| **Sentinel** | Segurança                   | Revisão defensiva e privacidade                  |
| **Scribe**   | Escrita                     | Conteúdo e documentação                          |
| **Flux**     | Processos                   | Dependências, fluxos e procedimentos             |
| **ARA225**   | Nexo · planejamento         | Prioridades, prazos e próximos passos            |
| **ARA34**    | Assistente pessoal          | Organização de código, hábitos, F1 e futebol     |
| **ARA1001**  | Constellation · comunicação | Rascunhos e fluxos para múltiplos canais         |
| **ARA426**   | Pulse · observabilidade     | Análise de métricas e disponibilidade fornecidas |
| **ARA427**   | Organização e foco          | Tarefas, blocos de foco e pausas                 |
| **ARA424**   | Consenso e fatos            | Evidências, contradições, incertezas e consenso  |

![Os seis especialistas ARA](docs/media/ara-agents.png)

ARA424 diferencia consenso de comprovação factual e sinaliza quando faltam fontes. ARA34 pede dados atualizados para resultados e calendários esportivos. ARA1001 prepara rascunhos; ARA426 analisa medições recebidas; ARA427 propõe sessões de foco. Esses papéis não ativam envio de mensagens, sondagem de serviços ou cronômetros externos. Os aplicativos independentes homônimos não são embutidos no pacote.

Use uma equipe pronta — **produto**, **campanha criativa**, **análise** ou **revisão** —, escolha até três especialistas ou use seleção automática por palavras-chave. Crie até 20 agentes próprios e atribua provedor/modelo por agente.

**Equipe:** planejamento → especialistas em paralelo → revisão → síntese. Até seis chamadas de modelo por pedido. **Direto:** uma chamada de Cortex. O modo demonstração é totalmente local e usa textos predefinidos, sem inferência ou chamadas faturáveis.

![Conversa e trilha real de execução](docs/media/conversation.png)

Cada etapa mostra seu estado, provedor, modelo, entrega e duração. Falha de um especialista fica visível; se outro concluir, a síntese recebe a indicação de contribuição ausente. Você pode cancelar, exportar o registro ou reutilizar o pedido. Não há tentativas automáticas que repitam cobranças.

> Os agentes são papéis especializados em chamadas de LLM, não conexões automáticas com repositórios homônimos. Eles não executam código, não navegam na web e não comprovam fatos externamente. O gateway remoto permite integrar implementações próprias pelo [contrato HTTP](docs/REMOTE_AGENTS.md).

## Vinta Image Studio

![Image Studio](docs/media/studio.png)

| Recurso                     | Arte local                    | Imagem com IA                                   |
| --------------------------- | ----------------------------- | ----------------------------------------------- |
| Motor                       | Canvas 2D procedural          | OpenAI Images                                   |
| Sem chave                   | Sim                           | Não                                             |
| Objetos descritos no prompt | Não; o texto determina a seed | Sim, conforme o modelo                          |
| Estilos                     | 6 paletas visuais             | 6 direções de arte acrescentadas ao prompt      |
| Formato                     | 1024 × 1024                   | Quadrado, paisagem ou retrato                   |
| Qualidade / transparência   | Composição fixa, fundo opaco  | Baixa, média ou alta; PNG transparente opcional |
| Galeria / download          | IndexedDB e PNG               | IndexedDB e PNG                                 |

Até 50 imagens por navegador, metadados exportáveis e reutilização de prompts. O estúdio não troca uma falha da API por uma composição procedural: erros são informados claramente. Edição de imagem por referência, inpainting e geração de vídeo não fazem parte desta versão.

## Memória que você controla

![Memórias locais](docs/media/memory.png)

Crie ou importe notas em TXT/Markdown, edite, fixe, busque e exporte. A seleção é **lexical**, sem embeddings: até quatro notas relevantes ou priorizadas são enviadas junto com o pedido quando a memória está ativada. A trilha registra quais notas foram usadas.

Notas, conversas e imagens ficam neste navegador. Não existe sincronização entre dispositivos; apagar os dados do site apaga o workspace. Se a cota do navegador for atingida, a interface avisa. Faça backups em **Conexões & preferências** e baixe imagens importantes em PNG.

## Começar

Requisitos: **Node.js 22 ou superior**, npm e um navegador moderno com IndexedDB. A instalação de dependências exige internet. Uma GPU não é necessária para explorar a interface ou criar arte procedural; a inferência local depende do modelo/servidor escolhido.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abra **http://localhost:3000**. O workspace inicia em **Demonstração local**, sem exigir chaves. Para uso com IA, configure ao menos um provedor e selecione-o na conversa.

### Execução de produção local

```bash
npm run build
npm start
```

Gere um token próprio e coloque o valor em `ARA_ACCESS_TOKEN` no arquivo `.env.local`:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Informe esse token em **Conexões & preferências**. Chamadas reais em produção são bloqueadas enquanto o token do servidor estiver vazio. O token digitado não é salvo em localStorage nem incluído no backup.

### Docker

Após configurar `.env.local`:

```bash
docker compose up --build
```

O container escuta na porta 3000, publicada apenas em `127.0.0.1`, roda sem privilégios e tem healthcheck. Para acessar Ollama no host Linux a partir do container, configure `OLLAMA_BASE_URL=http://host.docker.internal:11434` e permita acesso do container ao serviço. Instale o modelo separadamente. A configuração Docker está incluída; o build de container não foi executado no ambiente de entrega.

## Conectar inteligência

![Painel de conexões](docs/media/connections.png)

As chaves vivem em `.env.local`, exclusivamente no servidor. **Nunca** use variáveis `NEXT_PUBLIC_*` para segredos. Reinicie o servidor após alterar o ambiente. Escolher o provedor na interface não instala modelos nem valida automaticamente credenciais.

| Conexão        | Variáveis principais                                                     |
| -------------- | ------------------------------------------------------------------------ |
| OpenAI         | `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL`                      |
| API compatível | `COMPATIBLE_BASE_URL`, `COMPATIBLE_MODEL`, `COMPATIBLE_API_KEY` opcional |
| Ollama         | `OLLAMA_BASE_URL`, `OLLAMA_MODEL`                                        |
| Anthropic      | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`                                   |
| Gemini         | `GEMINI_API_KEY`, `GEMINI_MODEL`                                         |
| Imagens        | `IMAGE_API_KEY` ou `OPENAI_API_KEY`, `IMAGE_MODEL`                       |
| Agente remoto  | `REMOTE_AGENT_URL`, `REMOTE_AGENT_TOKEN`, `REMOTE_AGENT_MODEL`           |

Os modelos padrão estão em `.env.example`; disponibilidade e permissões dependem da conta. O campo de modelo da conversa pode sobrescrever o padrão. Cada agente pode ter sua própria atribuição. Em modo demonstração, essas atribuições permanecem inativas para garantir que nenhuma API seja chamada.

**Configurado** significa que as variáveis necessárias existem. **Testar conexão** faz uma chamada curta e pode consumir créditos. O adaptador compatível usa Chat Completions com streaming; diferenças de contrato em terceiros podem exigir ajustes. Para agentes próprios, veja [REMOTE_AGENTS.md](docs/REMOTE_AGENTS.md) e o [gateway executável](examples/remote-agent.mjs).

### Migração da edição 12+ v3

Em **Conexões & preferências → Migrar edição 12+ v3**, importe as conversas e notas da chave antiga de localStorage, se estiverem no mesmo endereço/navegador. Também é possível importar JSON no formato `{ "state": { "sessions": [...], "memories": [...] } }` da versão anterior. A restauração pede confirmação antes de substituir os textos do workspace ULTRA.

As chaves antigas, temas, embeddings, imagens e campos de raciocínio privado não são migrados. Os dados originais permanecem intactos. A ULTRA substitui o antigo HUD, o vórtice WebGL e a inferência Transformers.js no navegador; para modelos locais, use Ollama ou um endpoint compatível/remoto. Detalhes em [CHANGELOG.md](CHANGELOG.md).

## Qualidade e manutenção

```bash
npm run check          # TypeScript + testes de núcleo/adaptadores
npm run build          # Build de produção
npx playwright install chromium
npm run test:e2e       # Fluxos reais no navegador
npm run format        # Formatação do código
```

- Testes de dependências entre agentes, paralelismo, falhas parciais e cancelamento.
- SSE/NDJSON, UTF-8, validação, limites de corpo e proteção de origem/token.
- Contratos de OpenAI, APIs compatíveis, Ollama, Anthropic, Gemini, gateway remoto e geração de imagens com HTTP simulado.
- Fluxos de conversa, agente personalizado, notas, PNG, persistência, mobile e comandos no navegador.
- Workflow de integração contínua incluído em `.github/workflows/ci.yml`.

As integrações faturáveis foram verificadas com respostas simuladas, **não com credenciais reais**. Confira [VALIDATION.md](docs/VALIDATION.md) para o escopo da entrega. Depois do build, `npm run screenshots` reproduz as capturas com Playwright sem chamar modelos externos. Com Pillow instalado, `python scripts/tour.py` monta o GIF a partir dessas telas.

## Por dentro

| Documento                                | Conteúdo                                    |
| ---------------------------------------- | ------------------------------------------- |
| [Arquitetura](ARCHITECTURE.md)           | Módulos, execução, persistência e limites   |
| [API](docs/API.md)                       | Endpoints, eventos e contratos              |
| [Agentes remotos](docs/REMOTE_AGENTS.md) | Integração HTTP e exemplo executável        |
| [Segurança](docs/SECURITY.md)            | Credenciais, origem, proteção e privacidade |
| [Changelog](CHANGELOG.md)                | Novidades e mudanças incompatíveis          |
| [Validação](docs/VALIDATION.md)          | Testes realizados e limitações              |

Este projeto é um **workspace pessoal**, não um serviço multiusuário e não um sistema operacional de kernel. Os limites em memória são por processo, não distribuídos.

### Créditos e referências

Logo Ara OS 12 ULTRA fornecida com o projeto. Fonte Inter distribuída sob [SIL Open Font License](public/fonts/OFL.txt). Ícones Lucide. Imagens de demonstração produzidas pelo motor procedural Vinta; screenshots capturados da aplicação.

Contratos consultados: [OpenAI Images](https://developers.openai.com/api/docs/guides/image-generation), [Ollama Chat](https://docs.ollama.com/api/chat), [Anthropic Messages](https://platform.claude.com/docs/en/api/messages), [Gemini](https://ai.google.dev/api/generate-content) e [Next.js](https://nextjs.org/docs).

---

<div align="center"><strong>ARA OS 12 ULTRA</strong><br/><sub>DESIGNED TO THINK BEYOND.</sub></div>
