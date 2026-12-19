// 本地预览，仅提供前端必需文件
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const types = new Map([
  ['/index.html', 'text/html'],
  ['/style.css', 'text/css'],
  ['/app.js', 'text/javascript'],
  ['/art.js', 'text/javascript'],
  ['/engine.js', 'text/javascript']
])
const port = Number(process.env.PORT || 3000)
http.createServer((req,res) => {
  let file = req.url.split('?')[0]
  if (file === '/') file = '/index.html'
  if (!types.has(file)) return res.writeHead(404).end()
  fs.readFile(path.join(__dirname,file), (error,data) => {
    if(error) return res.writeHead(500).end()
    res.setHeader('Content-Type',types.get(file)+'; charset=utf-8')
    res.end(data)
  })
}).listen(port,'127.0.0.1',()=>console.log('大河文明 http://127.0.0.1:'+port))
