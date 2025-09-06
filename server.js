const http = require("http");
const fs = require("fs");
const path = require("path");
const fetch = require("node-fetch");

const PORT = 3000;

http.createServer((req, res) => {
  // Configurar CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // Rota proxy para GPT4All
  if (req.url === "/api/chat" && req.method === "POST") {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", async () => {
      try {
        const parsed = JSON.parse(body);
        
        console.log("📩 Recebida requisição do frontend:", JSON.stringify(parsed, null, 2));

        // Fazer requisição para o GPT4All
        const gptResponse = await fetch("http://localhost:4891/v1/chat/completions", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            model: "Llama 3.2 1B Instruct",
            messages: parsed.messages,
            max_tokens: parsed.max_tokens || 100,
            stream: false
          })
        });

        console.log("📨 Status do GPT4All:", gptResponse.status);
        
        if (!gptResponse.ok) {
          throw new Error(`GPT4All retornou status: ${gptResponse.status}`);
        }

        const data = await gptResponse.json();
        console.log("✅ Resposta do GPT4All:", JSON.stringify(data, null, 2));

        // Extrair a mensagem
        let message = "Sem resposta";
        if (data.choices && data.choices[0]) {
          message = data.choices[0].message?.content || 
                   data.choices[0].text || 
                   "Resposta vazia";
        }

        console.log("💬 Mensagem extraída:", message);

        res.writeHead(200, { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*"
        });
        res.end(JSON.stringify({ message }));

      } catch (err) {
        console.error("❌ Erro detalhado:", err);
        res.writeHead(500, { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*"
        });
        res.end(JSON.stringify({ 
          message: "Erro: " + err.message 
        }));
      }
    });
    return;
  }

  // Servir arquivos estáticos (seu HTML)
  let filePath = path.join(__dirname, req.url === "/" ? "poggers.html" : req.url);
  
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end("Arquivo não encontrado");
    } else {
      const ext = path.extname(filePath);
      const contentType = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json'
      }[ext] || 'text/plain';
      
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    }
  });

}).listen(PORT, () => console.log(`Servidor rodando em http://127.0.0.1:${PORT}`));