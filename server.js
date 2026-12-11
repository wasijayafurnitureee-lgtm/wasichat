const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const multer=require('multer');
const path=require('path');
const fs=require('fs');
const app=express();
const server=http.createServer(app);
const io=new Server(server);
const uploadDir=path.join(__dirname,'uploads');
if(!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir,{recursive:true});
const storage=multer.diskStorage({
  destination:(req,file,cb)=>cb(null,uploadDir),
  filename:(req,file,cb)=>cb(null,Date.now()+'-'+file.originalname.replace(/\s/g,'_'))
});
const upload=multer({storage});
app.use(express.static(__dirname));
app.use('/uploads',express.static(uploadDir));
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.post('/upload',upload.single('photo'),(req,res)=>{
  if(!req.file) return res.status(400).json({error:'no file'});
  res.json({url:'/uploads/'+req.file.filename});
});
let users={};
io.on('connection',(socket)=>{
  socket.on('join',(name)=>{
    users[socket.id]=name||'Teman';
    socket.broadcast.emit('user-join',users[socket.id]);
    io.emit('online',Object.values(users));
  });
  socket.on('chat',(data)=>{ socket.broadcast.emit('chat',data); });
  socket.on('call-user',(data)=>{ socket.broadcast.emit('incoming-call',data); });
  socket.on('call-accept',()=>{ socket.broadcast.emit('call-accepted'); });
  socket.on('call-reject',()=>{ socket.broadcast.emit('call-rejected'); });
  socket.on('call-end',()=>{ socket.broadcast.emit('call-ended'); });
  socket.on('signal',(data)=>{ socket.broadcast.emit('signal',data); });
  socket.on('disconnect',()=>{ delete users[socket.id]; io.emit('online',Object.values(users)); });
});
const PORT=process.env.PORT || 3000;
server.listen(PORT,()=>console.log('WasiChat jalan di '+PORT));
