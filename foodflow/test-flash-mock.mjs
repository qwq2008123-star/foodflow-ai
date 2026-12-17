// Offline contract tests. Only flash-test.mjs deliberately calls the provider.
import {readOrder} from './intake.js'
import {localParse} from './supply.js'
export async function mockFlash(page){
 await page.route('**/vision',r=>{
  const text='永联学校食堂\n土豆 50斤\n西红柿 30斤\n上海青 20斤\n大白菜 2袋\n鸡蛋 100个'
  return r.fulfill({json:{text,...readOrder(text,localParse)}})
 })
 await page.route('**/ai',r=>{
  const {kind,input}=r.request().postDataJSON()
  return r.fulfill({json:kind==='edit'?{command:JSON.parse(input).要求}:readOrder(input,localParse)})
 })
}
