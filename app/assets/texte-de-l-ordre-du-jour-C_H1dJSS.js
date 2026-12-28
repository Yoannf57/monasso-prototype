import{Rs as e,ic as t,js as n,ls as r,ws as i}from"./index-DgtI5m8l.js";var a=t.espace.reunions,o=a.partage;function s(t){if(t.dateAChoisir||t.jour===``)return a.sondage.dateAChoisir;let r=e(t.jour);return t.heure===``?r:t.heureFin?o.deA(r,n(t.heure),n(t.heureFin)):o.aHeure(r,n(t.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:i({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(e){let t=e.ordreDuJour??[];return[[r(e),s(e),l(e)].filter(Boolean).join(`
`),...t.length>0?[[o.ordre,...t.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};