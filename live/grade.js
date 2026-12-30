/* Copied from index.html by tools/build.mjs. Don't edit here. */
function nrm(x){return String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064B-\u0655\u0670\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/&/g," and ")
  .replace(/[^a-z0-9ء-ي]+/g," ").trim().split(" ").filter(w=>w&&!["the","a","an","and","of"].includes(w)).map(w=>w.replace(/^ال(?=..)/,"")).join("")}
function lev(a,b){if(a===b)return 0;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
/* Lenient answer check. "exact": same after folding spelling variants. "near": a few typos away. */
const fold=x=>x.replace(/ph/g,"f").replace(/ck/g,"k").replace(/c/g,"k").replace(/q/g,"k").replace(/z/g,"s").replace(/y/g,"i").replace(/ee|ea/g,"i").replace(/oo|ou/g,"u").replace(/w/g,"u")
  .replace(/ذ/g,"ز").replace(/ث/g,"س").replace(/ظ/g,"ز").replace(/ء/g,"").replace(/(.)\1+/g,"$1");
function shGrade(v,q){const g=nrm(v),a=nrm(q.a);if(!g)return "";const tol=n=>n<=4?0:n<=7?1:n<=12?2:3,fg=fold(g);
  const cands=[a,...(q.alts||[]).map(nrm)];if(/person|footballer|ممثل|مطرب|لعيب/.test(q.cat)){const ws=String(q.a).trim().split(/\s+/);if(ws.length>1){const last=nrm(ws[ws.length-1]);if(last.length>=4)cands.push(last)}}
  let best="";for(const c of cands){const fc=fold(c);if(g===c||fg===fc)return "exact";if(lev(fg,fc)<=tol(fc.length)&&g.length>=Math.ceil(c.length*.75))best="near"}
  return best}
export { shGrade };
