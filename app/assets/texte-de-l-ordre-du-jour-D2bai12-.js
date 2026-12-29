import{$c as e,Kc as t,wc as n,yl as r,zc as i}from"./index-4tZ_YdvH.js";var a=r.espace.reunions,o=a.partage;function s(n){if(n.dateAChoisir||n.jour===``)return a.sondage.dateAChoisir;let r=e(n.jour);return n.heure===``?r:n.heureFin?o.deA(r,t(n.heure),t(n.heureFin)):o.aHeure(r,t(n.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:i({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(e){let t=e.ordreDuJour??[];return[[n(e),s(e),l(e)].filter(Boolean).join(`
`),...t.length>0?[[o.ordre,...t.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};