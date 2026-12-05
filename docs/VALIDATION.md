# Registro de validação — ULTRA 12.2.1

## Executado nesta entrega

| Verificação                                | Resultado                                                       |
| ------------------------------------------ | --------------------------------------------------------------- |
| TypeScript estrito (`npm run typecheck`)   | Aprovado                                                        |
| Testes de núcleo/adaptadores (`npm test`)  | 30 testes aprovados, incluindo subtestes                        |
| Build de produção (`npm run build`)        | Aprovado; rotas de página e APIs geradas                        |
| Playwright / Chromium (`npm run test:e2e`) | 10 cenários aprovados                                           |
| Auditoria de dependências de produção      | 0 vulnerabilidades reportadas por `npm audit --omit=dev`        |
| Capturas da aplicação em build de produção | 13 telas reais, sem chamadas faturáveis                         |
| Interface mobile                           | 390 × 844, navegação, tema e verificação de overflow horizontal |

Os testes de navegador cobrem conversa de equipe, etapas concluídas, exportação Markdown, recarga de estado, notas fixadas, criação de agente, atribuição de modelo, exportação de backup, criação/download/exclusão de PNG procedural, persistência IndexedDB, cancelamento e atalhos. Validação de API inclui origem não permitida e recusa de geração de imagem sem credencial.

Os testes de núcleo exercitam o paralelismo, a ordem de dependências, o contexto recebido na síntese, falhas parciais/totais, propagação de aborto, proteção do modo demonstração, parsers SSE/NDJSON em fragmentos UTF-8, migração sem chaves e sem campos privados, restauração de execuções interrompidas, limite de corpo e autorização.

Os cenários novos verificam ALL BLACK com fundos RGB (0, 0, 0), cores ao vivo, independência entre temas, recarga da personalização, cores por agente, os seis cartões ARA, importação inválida sem alterar estado, exportação da paleta e restauração sem apagar cores dos agentes. Os testes de núcleo cobrem migração de aparência, validação de HEX e a passagem das instruções dos seis novos agentes ao orquestrador.

Na 12.2.1, o teste de identidade decodifica os PNGs no navegador e verifica cantos com alpha zero, área transparente e conteúdo visível. Também verifica ausência de fundo no contêiner, contraste nas seis paletas e em quatro cores personalizadas do menu, além do favicon versionado. A remoção de fundo foi produzida a partir da referência visual; não é uma cópia pixel a pixel da imagem original.

## Integrações simuladas

OpenAI, API compatível, Ollama, Anthropic, Gemini e agente remoto foram testados com HTTP simulado nos formatos esperados. Geração de imagens foi testada com resposta base64 simulada, parâmetros de qualidade/formato/transparência e erro de quota. Isso valida contratos e tratamento de resposta; não comprova disponibilidade de modelo, faturamento, desempenho ou autorização da conta do usuário.

## Não executado

- Chamadas reais a APIs faturáveis ou a um servidor Ollama do usuário.
- Build e execução de container Docker, pois Docker não estava disponível.
- Safari, Firefox, dispositivos físicos e auditoria formal de acessibilidade.
- Teste de carga distribuído ou uso multiusuário; esta edição tem escopo pessoal.

O tour GIF apresenta capturas reais de navegação. A conversa é explicitamente demonstrativa e as imagens exibidas no Studio são composições locais, não amostras de um serviço externo.
