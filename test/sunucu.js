// Testler için küçük dosya sunucusu
const http = require('http'), fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..');
const TUR = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.html': 'text/html' };
module.exports = () => new Promise(r => { const s = http.createServer((q, y) => { const f = path.join(kok, decodeURIComponent(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); if (!f.startsWith(kok) || !fs.existsSync(f)) { y.statusCode = 404; return y.end(); } y.setHeader('content-type', TUR[path.extname(f)] || 'text/plain'); y.end(fs.readFileSync(f)); }).listen(0, () => r(s)); });
