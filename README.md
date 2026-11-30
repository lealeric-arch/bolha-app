# Bolha - plástico bolha infinito

Jogo casual de relaxamento: estoure bolhas tocando ou arrastando o dedo. Folhas infinitas, som sintetizado, vibração, 8 cores para desbloquear e 3 tamanhos de bolha.

- Código do jogo: `www/` (HTML/CSS/JS puro, sem build)
- Empacotamento Android: Capacitor 8 (`capacitor.config.json`), pacote `br.com.entrecolunas.bolha`
- Ícone e splash: `assets/` (gerados no CI com `@capacitor/assets`)
- Arte da loja: `store/`
- Política de privacidade: `privacy-policy.html` (publicada via GitHub Pages)

## Build

O workflow `.github/workflows/build-aab.yml` roda a cada push na `main`, gera o AAB **sem assinatura** e publica como Release. O AAB é assinado fora do repositório com a chave de upload (que nunca vai para o Git) e então enviado ao Play Console.

Para testar no navegador basta abrir `www/index.html`.
