import{Ds as e,Qo as t,bs as n,ps as r,qs as i}from"./index-brErieFi.js";var a=i.espace.reunions,o=a.partage;function s(t){if(t.dateAChoisir||t.jour===``)return a.sondage.dateAChoisir;let r=e(t.jour);return t.heure===``?r:t.heureFin?o.deA(r,n(t.heure),n(t.heureFin)):o.aHeure(r,n(t.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:r({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(e){let n=e.ordreDuJour??[];return[[t(e),s(e),l(e)].filter(Boolean).join(`
`),...n.length>0?[[o.ordre,...n.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};