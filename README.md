# Long Way Home

A realistic journey-home driving game that runs in your browser. English and Turkish.

Play: https://mew1010.github.io/Long-Way-Home/

- No build step: plain ES modules and Three.js. To run it locally, `python3 -m http.server` is enough.
- Tests: `for t in test/*.mjs; do node $t; done`
- Text: Turkish sentences in the code are the keys, English lives in `js/en.js`. `test/dil.mjs` lists anything untranslated.

## Türkçe

Tarayıcıda oynanan, gerçekçi bir eve dönüş ve araba sürme oyunu. Dil, Ayarlar > Oyun altından değişir. Derleme yok; yeni bir Türkçe metin eklenince İngilizcesi `js/en.js` dosyasına yazılır.
