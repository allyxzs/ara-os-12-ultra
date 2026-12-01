# API do workspace

Todas as rotas mutáveis aceitam JSON. Erros retornam `{ "error": "mensagem pública" }` com status apropriado. Requisições cross-origin são recusadas. Provedores reais exigem `Authorization: Bearer <ARA_ACCESS_TOKEN>` se o token estiver configurado; em produção o token é obrigatório. O cliente nunca envia chaves de provedores ou URLs arbitrárias.

## GET /api/connections

Lista provedores, modelos padrão, presença de configuração e necessidade de token. Não realiza chamadas aos provedores e não expõe chaves, tokens ou URLs privadas. `configured` não é um healthcheck.

## POST /api/connections

```json
{ "provider": "ollama", "model": "qwen2.5:7b" }
```

Executa uma mensagem curta e retorna `{ "ok": true, "latencyMs": 123, "model": "…" }`. Pode consumir créditos. Provedor `demo` responde localmente. Limite de corpo: 4 KB.

## POST /api/runs

```json
{
  "prompt": "Proponha uma API de tarefas com testes",
  "provider": "ollama",
  "model": "",
  "mode": "team",
  "selected": ["kernelis", "sentinel"],
  "history": [],
  "assignments": {},
  "customAgents": [],
  "memories": [],
  "useMemory": true
}
```

`provider`: `demo`, `openai`, `compatible`, `ollama`, `anthropic`, `gemini` ou `remote`. `model` vazio usa o padrão do servidor. `mode` aceita `team` e `chat`. `selected` vazio faz seleção lexical; o máximo são três especialistas. Archon, Veritas e Cortex são papéis de base e não entram em `selected`.

Atribuição por agente:

```json
{ "assignments": { "kernelis": { "provider": "ollama", "model": "qwen2.5:7b" } } }
```

Resposta `text/event-stream`:

| Evento     | Campos                                                                                     | Momento                                |
| ---------- | ------------------------------------------------------------------------------------------ | -------------------------------------- |
| `start`    | `runId`, `steps`, `memoryIds`                                                              | Plano de execução criado               |
| `step`     | `step` com `id`, `agentId`, `status`, `provider`, `model`, `output`, `durationMs`, `error` | Mudança de estado de uma etapa         |
| `token`    | `token`                                                                                    | Fragmento da síntese final             |
| `complete` | `durationMs`                                                                               | Síntese final concluída                |
| `error`    | `error`                                                                                    | Falha terminal após abertura do stream |

`runId` do servidor identifica a execução HTTP. A interface mantém também seu próprio ID local para criar o registro antes da conexão. Campos opcionais só aparecem quando disponíveis. Etapas: `waiting`, `running`, `complete`, `error`, `cancelled`. Erros anteriores à abertura usam HTTP 4xx/5xx; erros posteriores usam evento SSE. O consumidor precisa observar `complete`, pois HTTP 200 sozinho não comprova sucesso.

Heartbeat a cada 15 segundos. Body máximo 600 KB em bytes, prompt de 20.000 caracteres, histórico de até 16 mensagens e 20 agentes personalizados. Conexões com provedores têm timeout de 120 segundos; execução inteira, 280 segundos. Fechar/cancelar o stream aborta o trabalho em andamento.

## POST /api/image

```json
{
  "prompt": "Uma biblioteca futurista iluminada pelo amanhecer",
  "style": "Fotografia cinematográfica, luz suave",
  "size": "1536x1024",
  "quality": "medium",
  "background": "opaque"
}
```

Formatos: `1024x1024`, `1536x1024`, `1024x1536`. Qualidade: `low`, `medium`, `high`. Fundo: `opaque`, `transparent`. Uma imagem por chamada, saída PNG base64. O modelo é configurado em `IMAGE_MODEL`. Corpo máximo 16 KB. Timeout de 230 segundos.

Retorna `id`, `prompt`, `style`, `size`, `engine`, `dataUrl`, `createdAt`. Falhas nunca viram imagens procedurais automaticamente. O motor local Canvas funciona exclusivamente no navegador e não usa este endpoint.
