# Conectando agentes remotos

O adaptador remoto permite conectar o workspace a um gateway de agentes já existente. É um contrato HTTP simples, **não uma implementação de MCP ou A2A**. Não descobre repositórios GitHub e não executa automaticamente os projetos com nomes semelhantes aos agentes internos.

## Contrato

Configure no servidor Ara:

```dotenv
REMOTE_AGENT_URL=http://127.0.0.1:9001/run
REMOTE_AGENT_TOKEN=
REMOTE_AGENT_MODEL=
```

Defina seu próprio token em ambos os serviços. Em Ecossistema → configurar agente, escolha **Agente remoto**. O adaptador envia:

```json
{
  "agentId": "kernelis",
  "model": "remote-agent",
  "messages": [
    { "role": "system", "content": "Papel, contexto e entregas anteriores…" },
    { "role": "user", "content": "Objetivo do usuário…" }
  ]
}
```

Headers: `Content-Type: application/json` e `Authorization: Bearer <REMOTE_AGENT_TOKEN>` quando configurado. Responda com HTTP 200:

```json
{ "content": "Entrega pública do agente remoto em texto ou Markdown." }
```

Use status 4xx/5xx para falhas. O adaptador não expõe o corpo desses erros ao navegador. O retorno é entregue como um único fragmento; o restante da equipe recebe a mesma saída. O serviço remoto deve respeitar autenticação, limites e cancelamento da conexão. No teste de conexão, `agentId` é `cortex`.

## Exemplo executável

`examples/remote-agent.mjs` é um gateway mínimo, sem dependências externas, que repassa mensagens a um endpoint compatível com Chat Completions. Não retorna uma resposta de IA simulada.

Defina as variáveis em um ambiente local seguro:

- `REMOTE_AGENT_TOKEN`: token escolhido por você; obrigatório.
- `WORKER_CHAT_URL`: URL completa de `/v1/chat/completions` do seu provedor ou modelo local.
- `WORKER_MODEL`: modelo instalado/disponível; obrigatório.
- `WORKER_API_KEY`: se o provedor exigir.
- `WORKER_PORT`: padrão `9001`.

```bash
node --env-file=.env.worker examples/remote-agent.mjs
```

O exemplo escuta apenas `127.0.0.1`. Para containers, use um serviço acessível pela rede interna e proteja-o adequadamente. O gateway não executa ferramentas nem código recebido. Personalize a implementação se sua infraestrutura já tiver agentes especializados com operações próprias, mantendo o contrato de resposta.
