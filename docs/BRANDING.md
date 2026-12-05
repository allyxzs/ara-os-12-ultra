# Identidade — 12.2.1

- `public/brand/ara-ultra.png`: wordmark preto em PNG RGBA. A aplicação o apresenta em preto ou branco conforme o contraste com o menu, preservando o canal alpha.
- `public/favicon.png`: monograma A de 128 × 128, transparente, com contorno claro para abas claras e escuras.
- O contêiner `.brand` é transparente. As URLs dos dois assets incluem `v=12.2.1` para renovar o cache.

Os assets foram preparados pelo gerador de imagens integrado a partir da referência fornecida pelo autor, inspecionados na aplicação e reduzidos para uso web com preservação do alpha. A tipografia é uma adaptação visual, não uma extração pixel a pixel. Nenhuma chave de API é necessária para usar esses assets.

## Especificações usadas

Wordmark: preservar a referência tipográfica “Ara OS 12” com “U L T R A” abaixo; lettering preto sólido, PNG com transparência real, sem fundo, sombra, brilho ou textura, composição horizontal com margens pequenas.

Favicon: isolar o A maiúsculo da identidade, manter o desenho geométrico sem serifa e o espaço triangular interno; preenchimento preto, contorno branco fino, fundo e espaços internos transparentes; sem placa, quadrado, sombra ou elementos adicionais.

A adaptação de contraste da logo depende da cor efetiva do menu, não apenas do nome do tema. O favicon tem contraste próprio porque a aba do navegador não usa a paleta do workspace.
