# Arquitetura ULTRA

Ara OS é um workspace web pessoal de IA, não um sistema operacional de kernel. A interface usa React; os adaptadores são executados em Route Handlers Node.js. Não há banco de dados remoto nem execução de código arbitrário.

```mermaid
flowchart TD
    UI[Workspace React] --> API[API Node.js]
    UI --> LS[Conversas e memória local]
    UI --> IDB[Galeria IndexedDB]
    API --> ARCHON[Plano de Archon]
    ARCHON --> TEAM[Até 3 especialistas em paralelo]
    TEAM --> REVIEW[Revisão de Veritas]
    REVIEW --> CORTEX[Síntese de Cortex]
    CORTEX --> SSE[Eventos SSE para interface]
    API --> IMG[OpenAI Images]
```

## Módulos

| Arquivo                   | Responsabilidade                                                       |
| ------------------------- | ---------------------------------------------------------------------- |
| `src/lib/catalog.ts`      | Papéis, nomes, workflows e seleção lexical de especialistas            |
| `src/lib/orchestrator.ts` | Dependências das etapas, paralelismo, contexto, demonstração e eventos |
| `src/lib/providers.ts`    | Adaptadores HTTP, credenciais do servidor e normalização de streaming  |
| `src/lib/stream.ts`       | Parser de SSE/NDJSON com preservação de fronteiras UTF-8               |
| `src/lib/security.ts`     | Origem, token, limites de corpo, concorrência e erros públicos         |
| `src/lib/schema.ts`       | Contratos validados de execuções e imagens                             |
| `src/lib/storage.ts`      | Backup, migração, localStorage e IndexedDB                             |
| `src/lib/procedural.ts`   | Gerador visual determinístico Canvas 2D, sem modelo de IA              |
| `src/components/*`        | Interfaces de conversa, equipe, criação, memória e conexões            |

## Semântica de execução

No modo Equipe, Archon produz um plano. Até três especialistas recebem esse plano e trabalham em paralelo. Veritas recebe o plano e as contribuições; Cortex recebe também a revisão. O modo Direto chama apenas Cortex. Os papéis compartilham o provedor/modelo da conversa, salvo atribuições por agente. O modelo não escolhe ferramentas nem executa ações externas.

Falha em um especialista é registrada e marcada na síntese, desde que outro especialista tenha concluído. Falha de todos, do planejamento, da revisão ou da síntese interrompe a execução. `complete` significa que a síntese terminou; consulte as etapas para identificar execução parcial. Não há retry automático de pedidos faturáveis. “Usar pedido novamente” preenche o compositor para uma nova execução completa sob controle do usuário.

O orçamento é de até seis chamadas por execução, 4.096 tokens de saída solicitados por chamada, 120 s por chamada e 280 s por execução. Esses limites podem interromper modelos locais lentos. A síntese final transmite tokens; entregas intermediárias aparecem ao concluir. Cancelamento propaga AbortSignal e fecha o stream, mas faturamento/compute já aceitos pelo provedor podem continuar.

## Memória e persistência

Memórias são notas, não embeddings. Palavras-chave normalizadas selecionam até quatro notas; fixadas recebem prioridade de pontuação, sem garantia absoluta de inclusão se outras notas tiverem maior relevância. Cada nota contribui com até 5.000 caracteres; contexto entre agentes é limitado a 40.000 caracteres. Histórico enviado: até 16 mensagens. Instruções de sistema orientam o modelo a tratar contexto como dados, sem garantia de eliminar prompt injection.

localStorage contém até 50 conversas de 200 mensagens, 100 notas, 30 execuções e 20 agentes personalizados. Limites lógicos não garantem caber na cota do navegador; a interface avisa quando a gravação falha. Galeria usa IndexedDB, até 50 imagens. Backup JSON não contém imagens nem token de acesso. Limpar os dados do navegador remove o workspace; faça backups. Não há criptografia em repouso ou sincronização entre dispositivos.

## Operação

Limites de 20 pedidos/minuto e três operações simultâneas são globais por processo. Reinícios zeram esses contadores; múltiplas réplicas exigem limitador compartilhado. O token é de acesso ao workspace pessoal, não uma solução multiusuário. HTTPS e controle de acesso externo são necessários para acesso pela internet. URLs de provedores são definidas somente pelo administrador no ambiente; o cliente não escolhe destinos HTTP. Redirecionamentos são recusados.

O modo demonstração não acessa nenhum provedor, mesmo com atribuições salvas. Não há métricas inventadas de confiança, uso de tokens ou GPU. A revisão de um LLM não equivale a prova formal, verificação factual externa ou execução de testes.

## Aparência na edição 12.2.0

`src/lib/appearance.ts` define 34 tokens semânticos, os modos dark/light/black, seis paletas e os schemas de importação. `Appearance.tsx` edita somente preferências locais. `Workspace` aplica as variáveis CSS na raiz e salva o estado com o mesmo debounce do workspace. Cores individuais usam `--agent-{id}`.

O schema de workspace permanece na versão 1 para preservar os backups ULTRA existentes: o novo campo `appearance` tem padrões explícitos. Paletas isoladas são JSON com `kind: ara-ultra-palette`, `version: 1`, `theme`, `colors` e `agentColors`; aceitam apenas HEX de seis dígitos e chaves conhecidas. Não há CSS arbitrário ou URLs na importação.

Os seis agentes ARA são entradas do catálogo canônico, com instruções próprias e os mesmos adaptadores dos demais agentes. ARA424 avalia evidências do contexto recebido; ele não recebe automaticamente resultados de especialistas que estão rodando em paralelo. Veritas continua responsável pela revisão após essas entregas. A consulta a fontes externas depende de um serviço remoto próprio.

## Identidade transparente na 12.2.1

Os assets de marca são PNG RGBA. O wordmark usa lettering preto com transparência; o CSS aplica `brightness(0)` e `invert` conforme a comparação de contraste entre preto/branco e a cor real `sidebar`. Não é acrescentado fundo à imagem. O favicon é um monograma A de 128 × 128 com contorno claro e alpha preservado; sua aparência independe das cores da aplicação porque a aba pertence à interface do navegador. URLs versionadas evitam reutilização dos assets opacos da edição anterior.
