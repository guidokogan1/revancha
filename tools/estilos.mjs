import { readFileSync, writeFileSync } from 'node:fs';
import { bundle } from './bundle.mjs';

const [, , pictures, out] = process.argv;
const styles = [['afiche', 'Afiche', 'Pocas tintas planas, como un póster impreso'], ['consola', 'Consola 2000', 'Píxel grueso, como los de aquella época'], ['noche', 'Noche', 'Realista, a contraluz y con piso mojado']];
const cards = styles.map(([id, name, line]) => `<button data-pick="${id}"><img alt="" src="data:image/jpeg;base64,${readFileSync(`${pictures}/pick-${id}.jpg`).toString('base64')}"><b>${name}</b><span>${line}</span></button>`).join('');
const gate = `<div id="pickStyle"><style>
#pickStyle{position:fixed;inset:0;z-index:99;overflow:auto;background:#14161a;color:#f4f1ea;font:500 16px/1.35 Archivo,system-ui,sans-serif;padding:24px max(16px,env(safe-area-inset-left)) 32px}
#pickStyle h1{font:800 26px/1.1 Archivo,system-ui,sans-serif;margin:0 auto 4px;max-width:960px}
#pickStyle p{margin:0 auto 20px;max-width:960px;color:#b9bdc4}
#pickStyle div{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;max-width:960px;margin:0 auto}
#pickStyle button{display:grid;gap:4px;text-align:left;color:inherit;font:inherit;background:none;border:0;padding:0;cursor:pointer}
#pickStyle img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;margin-bottom:6px}
#pickStyle b{font-size:20px}#pickStyle span{color:#b9bdc4}
#pickStyle button:focus-visible{outline:3px solid #fff;outline-offset:4px}
</style><h1>Elegí una estética y jugá</h1><p>Es el mismo juego. Para probar otra, volvé a cargar la página.</p><div>${cards}</div></div>
<script>document.querySelectorAll('[data-pick]').forEach((button) => { button.onclick = () => { window.ESTILO = button.dataset.pick; document.documentElement.dataset.estilo = window.ESTILO; document.querySelector('#pickStyle').remove(); document.querySelectorAll('script[type="text/later"]').forEach((old) => { const run = document.createElement('script'); run.textContent = old.textContent; old.replaceWith(run); }); }; });</script>`;
let html = bundle();
const at = html.indexOf('<script>');
html = html.slice(0, at) + html.slice(at).replaceAll('<script>', '<script type="text/later">').replace('</body>', () => `${gate}\n</body>`);
writeFileSync(out, html.replace('<title>Bola Fútbol</title>', '<title>Bola Fútbol: tres estéticas</title>'));
