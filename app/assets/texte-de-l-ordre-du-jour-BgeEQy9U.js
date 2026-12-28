import{Zs as e,_s as t,js as n,ns as r,ws as i}from"./index-BxZX7IlE.js";var a=e.espace.reunions,o=a.partage;function s(e){if(e.dateAChoisir||e.jour===``)return a.sondage.dateAChoisir;let t=n(e.jour);return e.heure===``?t:e.heureFin?o.deA(t,i(e.heure),i(e.heureFin)):o.aHeure(t,i(e.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:t({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(e){let t=e.ordreDuJour??[];return[[r(e),s(e),l(e)].filter(Boolean).join(`
`),...t.length>0?[[o.ordre,...t.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};