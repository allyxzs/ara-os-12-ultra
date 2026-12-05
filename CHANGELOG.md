# Changelog

## 12.2.1 — Identidade transparente

- Logo em PNG com canal alpha, baseada no arquivo fornecido.
- Remoção do fundo preto do contêiner da marca.
- Contraste automático da logo pela cor efetiva do menu: preto em superfícies claras e branco em superfícies escuras.
- Favicon PNG transparente com o monograma A e contorno claro, sem placa de fundo.
- Assets versionados na UI para renovar cache e capturas/GIF atualizados.
- Teste de navegador verifica alpha dos dois arquivos, seis paletas e cores personalizadas do menu.

## 12.2.0 — ALL BLACK & personalização

- Numeração desta edição definida como 12.2.0; o registro da entrega ULTRA anterior é mantido abaixo.
- Modo ALL BLACK com superfícies principais em preto puro.
- Editor de 34 cores, cores individuais por agente e seis paletas prontas.
- Ajustes independentes por modo, prévia instantânea, contraste, restauração e importação/exportação de paletas validadas.
- Backups ULTRA anteriores recebem os padrões de aparência sem perder conversas ou configurações.
- Logo original convertida para PNG sem alterar os pixels; favicon também em PNG.
- ARA225, ARA34, ARA1001, ARA426, ARA427 e ARA424: total de 20 especialistas integrados à seleção e orquestração.
- README com capturas reais e tour GIF atualizados.

## 12.9.0 — Ara OS 12 ULTRA

### Experiência

- Interface reconstruída com navegação lateral, temas claro/escuro, layout responsivo e identidade ULTRA fornecida pelo autor.
- Página inicial com ações rápidas, equipes prontas e contadores derivados dos dados locais.
- Paleta de comandos (Ctrl/Cmd + K), exportação Markdown, anexos de texto e histórico de conversas.
- Fontes locais: nenhuma chamada a um CDN de fontes.

### Ecossistema

- 14 agentes: os 10 nomes da edição 12+ foram mantidos e receberam papéis mais claros; Atlas, Sentinel, Scribe e Flux ampliam a equipe.
- Execuções independentes: plano → até 3 especialistas em paralelo → revisão → síntese.
- Eventos SSE, entregas por agente, tempos reais, erros individuais e cancelamento.
- Roteamento por palavras-chave ou seleção manual; até 20 agentes personalizados.
- Provedor/modelo específico por agente e adaptador de serviço remoto documentado.
- OpenAI, APIs compatíveis, Ollama, Anthropic e Gemini.

### Criação e contexto

- Image Studio com OpenAI Images, qualidade, três formatos e transparência PNG.
- Arte procedural local mantida e claramente diferenciada de imagens com IA.
- Galeria IndexedDB, download de PNG, metadados, seed e reutilização de prompts.
- Memória local com notas editáveis, fixação, busca lexical e controle de envio ao provedor.
- Backup validado e migração dos campos compatíveis de conversas/notas da edição 12+ v3.

### Base técnica

- Next.js 16.4.6, React 19.3.1 e Zod 4.6.7; lockfile incluído.
- Chaves somente em variáveis de servidor. Token de acesso para provedores reais em produção.
- Limites de corpo, concorrência, tamanho de resposta e tempo; validação de origem.
- Docker com execução não-root, CI e testes de núcleo/adaptadores/navegador.

### Alterações incompatíveis

- O HUD de telemetria decorativa, o vórtice WebGL e os controles antigos foram substituídos pelo workspace ULTRA.
- A inferência Transformers.js no navegador e o backend PyTorch empacotado deixam de fazer parte da distribuição. Use Ollama ou um servidor compatível/remoto para inferência local.
- Os endpoints antigos `/api/chat` e `/api/agents` foram substituídos pelo contrato em `docs/API.md`.
- Temas, API keys, rastros de raciocínio privado, embeddings e imagens antigas não são migrados. O armazenamento original não é modificado.
- Não há página HTML independente: a aplicação usa servidor Node.js para os adaptadores.
