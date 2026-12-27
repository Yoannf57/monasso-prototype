import{Wo as e,as as t,fs as n,ys as r,zs as i}from"./index-CbIw1525.js";var a=i.espace.reunions,o=a.partage;function s(e){if(e.dateAChoisir||e.jour===``)return a.sondage.dateAChoisir;let t=r(e.jour);return e.heure===``?t:e.heureFin?o.deA(t,n(e.heure),n(e.heureFin)):o.aHeure(t,n(e.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:t({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(t){let n=t.ordreDuJour??[];return[[e(t),s(t),l(t)].filter(Boolean).join(`
`),...n.length>0?[[o.ordre,...n.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};