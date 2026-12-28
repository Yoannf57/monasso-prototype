import{Hs as e,Ss as t,cs as n,hs as r,qo as i}from"./index-OKJfDgJe.js";var a=e.espace.reunions,o=a.partage;function s(e){if(e.dateAChoisir||e.jour===``)return a.sondage.dateAChoisir;let n=t(e.jour);return e.heure===``?n:e.heureFin?o.deA(n,r(e.heure),r(e.heureFin)):o.aHeure(n,r(e.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:n({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(e){let t=e.ordreDuJour??[];return[[i(e),s(e),l(e)].filter(Boolean).join(`
`),...t.length>0?[[o.ordre,...t.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};