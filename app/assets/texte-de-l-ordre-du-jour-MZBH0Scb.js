import{Eo as e,Jo as t,Vo as n,ts as r,xs as i}from"./index-C_Clf27X.js";var a=i.espace.reunions,o=a.partage;function s(e){if(e.dateAChoisir||e.jour===``)return a.sondage.dateAChoisir;let n=r(e.jour);return e.heure===``?n:e.heureFin?o.deA(n,t(e.heure),t(e.heureFin)):o.aHeure(n,t(e.heure))}var c=e=>e.dateAChoisir?a.sondage.dateAChoisir:n({jour:e.jour,heure:e.heure},{jour:e.jour,heure:e.heureFin??null}),l=e=>e.aDistance?a.aDistance:e.lieu;function u(t){let n=t.ordreDuJour??[];return[[e(t),s(t),l(t)].filter(Boolean).join(`
`),...n.length>0?[[o.ordre,...n.map((e,t)=>o.numero(t+1,e))].join(`
`)]:[]].join(`

`)}export{u as i,l as n,s as r,c as t};