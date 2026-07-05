# /src/sprites — assets finais

Por enquanto, **todos os sprites do jogo são placeholders gerados proceduralmente**
em `src/utils/textures.ts` (formas geométricas coloridas em pixel art, desenhadas
via canvas na inicialização — nenhum arquivo de imagem é necessário).

Quando os sprites finais existirem, coloque-os nesta pasta e:

1. Carregue-os na `BootScene` com `this.load.spritesheet(...)` / `this.load.image(...)`;
2. Remova (ou condicione) a chamada correspondente em `gerarTexturas()`,
   mantendo as MESMAS chaves de textura (`sophia`, `vironte`, `bacilo`, etc.)
   e a mesma numeração de quadros — assim nenhuma outra parte do código muda.

Chaves de textura usadas pelo jogo:

| Chave | Conteúdo | Quadros |
|---|---|---|
| `sophia` | folha 16×24 | 0-1 idle · 2-5 corre · 6 sobe · 7 cai · 8 ataque · 9 dano · 10 vitória · 11 derrota |
| `vironte`, `vironte-x` | vírus 16×15 | 0-1 (flap) |
| `bacilo`, `bacilo-duplo`, `bacilo-mini` | bactérias | 0-1 (anda) |
| `projetil-vacina`, `item-vacina`, `item-kit` | projétil e coletáveis | único |
| `tile-hospital`, `tile-clinica`, `tile-floresta`, `tile-casas` | tiles 16×16 | único |
| `plataforma-movel`, `porta-saida`, `checkpoint`, `checkpoint-ativo` | objetos | único |
