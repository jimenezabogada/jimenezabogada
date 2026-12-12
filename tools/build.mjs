// Genera en/index.html a partir de index.html (atributos data-en*) y compila el CSS.
// Uso: npm run build  (ejecutarlo después de cambiar index.html, aviso-legal.html o 404.html)
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {execSync} from 'node:child_process';
import {parse} from 'node-html-parser';

const doc = parse(readFileSync('index.html', 'utf8'), {comment: true});
doc.querySelector('html').setAttribute('lang', 'en');

for (const el of doc.querySelectorAll('*')) {
    for (const [name, value] of Object.entries(el.attributes)) {
        if (name.startsWith('data-en-')) el.setAttribute(name.slice(8), value);
    }
    const text = el.getAttribute('data-en');
    if (text) {
        const node = el.childNodes.find(n => n.nodeType === 3 && n.rawText.trim());
        if (!node) throw new Error('data-en sin texto: ' + text);
        node.rawText = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    }
    for (const name of Object.keys(el.attributes)) {
        if (name.startsWith('data-en')) el.removeAttribute(name);
    }
    // en/ está un nivel por debajo
    for (const name of ['href', 'src']) {
        const v = el.getAttribute(name);
        if (v && /^(assets\/|images\/|aviso-legal)/.test(v)) el.setAttribute(name, '../' + v);
    }
    const style = el.getAttribute('style');
    if (style) el.setAttribute('style', style.replace("url('assets/", "url('../assets/"));
}
for (const a of doc.querySelectorAll('a[data-lang]')) {
    const en = a.getAttribute('data-lang') === 'en';
    a.setAttribute('href', en ? './' : '../');
    a.setAttribute('class', a.getAttribute('class').replace(/ (active|text-gray-300)\b/, en ? ' active' : ' text-gray-300'));
}
mkdirSync('en', {recursive: true});
writeFileSync('en/index.html', doc.toString());
execSync('npx tailwindcss -i src/styles.css -o assets/styles.css --minify', {stdio: 'inherit'});
