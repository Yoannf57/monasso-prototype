import{Dl as e,Pl as t,al as n,bl as r,eu as i}from"./index-tueFEXES.js";var a=i.espace.reunions,o=a.partage;function s(n){if(n.dateAChoisir||n.jour===``)return a.sondage.dateAChoisir;let r=t(n.jour);return n.heure===``?r:n.heureFin?o.deA(r,e(n.heure),e(n.heureFin)):o.aHeure(r,e(n.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:r({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(e){let t=e.ordreDuJour??[];return[[n(e),s(e),l(e)].filter(Boolean).join(`
`),...t.length>0?[[o.ordre,...t.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};