// GitHub Pages — статический хостинг SPA:
// 404.html = копия index.html, чтобы прямые ссылки /period, /dashboard, /seasons
// открывали приложение (Pages отдаёт 404.html с тем же бандлом).
// .nojekyll отключает Jekyll и сохраняет файлы с подчёркиваниями.
import { copyFileSync, writeFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
console.log('postbuild: dist/404.html и dist/.nojekyll готовы');
