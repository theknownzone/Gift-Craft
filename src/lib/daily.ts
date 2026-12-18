export const themes = [
 ['#571147','#a62283','#ec64b5','#ffd5f2'],
 ['#790e29','#ce163a','#fc6445','#ffe477'],
 ['#102354','#235cb9','#49bdf0','#ffe77d'],
 ['#063e37','#087162','#43ca78','#fff79c'],
 ['#52210b','#a64817','#ffaf45','#ffeec5'],
 ['#28144b','#6341bb','#ca8fff','#aefbff'],
 ['#071634','#14347e','#378ae0','#ffd885']
]
const layouts=[
 ['wrapped','tickets','pink','crate'],
 ['piggy','coins','rupee','wrapped'],
 ['clock','tickets','bell','pink'],
 ['crate','wrapped','tickets','pink']
]
export function artwork(day:number,slot:number,brand:string) {
 const meal=/^(swiggy|zomato)(\b|$)/i.test(brand)
 const items=meal?['noodles','rice','pink','tickets']:
 /^(blinkit|zepto|bigbasket)(\b|$)/i.test(brand)?['greens','bags','wrapped','tickets']:
 /^(amazon|flipkart|myntra)(\b|$)/i.test(brand)?['bags','wrapped','pink','tickets']:layouts[slot]
 const [a,b,c,d]=items
 return {items:day%2?[b,a,c,d]:[a,b,d,c],colors:themes[(day+slot*2)%7],pattern:(day+slot)%4}
}
