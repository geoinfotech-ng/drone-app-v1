const http=require("http"),{WebSocketServer,WebSocket}=require("ws"),PORT=3000;
const httpServer=http.createServer((req,res)=>{
  if(req.url==="/health"){res.writeHead(200,{"Content-Type":"application/json"});res.end(JSON.stringify({status:"ok",viewers:viewers.size,hasDrone:drone!==null}));return}
  res.writeHead(404);res.end()
});
const wss=new WebSocketServer({server:httpServer});
let drone=null,viewers=new Set(),lastTelemetry=null;
wss.on("connection",(ws,req)=>{
  const url=new URL(req.url,`http://${req.headers.host}`),role=url.searchParams.get("role");
  if(role==="drone"){
    console.log("[DRONE] Connected");drone=ws;
    ws.on("message",data=>{try{const t=JSON.parse(data);t.ts=Date.now();lastTelemetry=t;const msg=JSON.stringify(t);viewers.forEach(v=>{if(v.readyState===WebSocket.OPEN)v.send(msg)})}catch(e){console.error("[DRONE] Bad:",e.message)}});
    ws.on("close",()=>{console.log("[DRONE] Disconnected");drone=null;viewers.forEach(v=>{if(v.readyState===WebSocket.OPEN)v.send(JSON.stringify({type:"drone_disconnected"}))})});
  }else{
    console.log(`[VIEWER] Connected (${viewers.size+1})`);viewers.add(ws);
    if(lastTelemetry)ws.send(JSON.stringify(lastTelemetry));
    ws.on("close",()=>{viewers.delete(ws)})
  }
});
httpServer.listen(PORT,()=>console.log(`[TELEMETRY] Running on :${PORT}`));
