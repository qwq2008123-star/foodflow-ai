import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs'
import {readOrder,catalog} from './intake.js'
import {localParse} from './supply.js'
const binary='.local/scan'
let compiling
export async function scan(bytes){
 if(!fs.existsSync(binary)||fs.statSync(binary).mtimeMs<fs.statSync('Scan.swift').mtimeMs){
  compiling??=promisify(execFile)('swiftc',['Scan.swift','-o',binary],{timeout:30000}).finally(()=>{compiling=null})
  await compiling
 }
 const text=await new Promise((resolve,reject)=>{
  const p=execFile(binary,[],{timeout:8000},(e,out)=>e?reject(e):resolve(out.trim()))
  p.stdin.on('error',reject)
  p.stdin.end(bytes)
 })
 if(text==='FACE')return {hint:'画面中有人脸，请让订单遮满镜头，或切换摄像头。'}
 const compact=text.replace(/\s/g,'')
 const quantities=compact.match(/\d+(?:\.\d+)?(?:公斤|千克|斤|kg|袋|个|枚|克)/gi)||[]
 const product=catalog.some(([food,code,...aliases])=>[food,code,...aliases].some(n=>compact.includes(n)))
 if(!quantities.length||!(product||/采购单|订货单|食材订单/.test(compact)))
  return {hint:'正在等待订单，请靠近镜头，让商品名、数量和单位清晰可见。'}
 const parsed=readOrder(text.replace(/^(食材)?采购单\s*/,''),localParse)
 return {text,rows:parsed.rows,warning:parsed.warning,lines:quantities.length}
}
