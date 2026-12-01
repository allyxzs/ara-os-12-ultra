# Segurança e privacidade

- Chaves de provedores são lidas apenas no servidor; não há campos para armazená-las no navegador.
- `ARA_ACCESS_TOKEN` protege chamadas reais e é obrigatório em produção. O token digitado na interface vive na memória da aba, até a recarga.
- Demonstração e consulta de presença de configuração são públicas; não revelam credenciais.
- Tokens/segredos não devem ser colocados em notas, mensagens ou instruções de agentes.
- Backups JSON têm conteúdo pessoal em texto claro. Galeria e notas também não são criptografadas em repouso.
- URLs de provedores são configuradas pelo administrador, não pelo cliente. Redirecionamentos HTTP são bloqueados.
- Modelos veem mensagens e as notas selecionadas. Cada serviço tem suas próprias práticas de retenção.
- Markdown não permite HTML bruto nem carregamento automático de imagens externas. Links externos abrem com `noopener noreferrer`.
- A aplicação não executa HTML ou código retornado pelos modelos. Não navega, instala pacotes ou faz ações externas autonomamente.
- Limits: três operações concorrentes e 20 pedidos por minuto por processo. Sem Redis ou limitação distribuída.
- Um token compartilhado não separa usuários. Use esta edição como workspace pessoal. Não exponha uma instância sem HTTPS e autenticação.
- Para proxy reverso, defina `ARA_PUBLIC_ORIGIN` com o domínio exato. Não use curingas.
- O Docker publica apenas na interface loopback e roda como usuário sem privilégios. Segredos entram em runtime, não no build.

As dependências de produção foram verificadas com `npm audit --omit=dev` no momento da entrega, sem alertas reportados. Essa fotografia não substitui atualizações futuras.

Se encontrar um problema, reporte detalhes de reprodução ao mantenedor por um canal privado, sem anexar tokens ou informações pessoais.
