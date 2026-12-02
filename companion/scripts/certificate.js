import tls from 'node:tls';
import crypto from 'node:crypto';
import net from 'node:net';
const host=process.argv[2];
if(!net.isIP(host))throw new Error('Usage: node scripts/certificate.js PRINTER_IP');
// Inspection only; never authenticate or send printer commands here.
const socket=tls.connect({host,port:8883,rejectUnauthorized:false},()=>{
  const certificate=socket.getPeerCertificate();
  console.log(JSON.stringify({
    sha256:crypto.createHash('sha256').update(certificate.raw).digest('hex').toUpperCase(),
    issuer:certificate.issuer,expires:certificate.valid_to,
    note:'Inspection only. Verify this is your printer on your trusted LAN before configuring the fingerprint.'
  },null,2));
  socket.end();
});
socket.setTimeout(8000,()=>socket.destroy(new Error('TLS timeout')));
socket.on('error',error=>{console.error(error.message);process.exitCode=1;});
