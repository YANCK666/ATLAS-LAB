/* LAB 1.0 — fiscal calculations with explicit accounting scope. */
(function(g){
"use strict";
function calculate(v){const valid=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0;const ratio=(a,b)=>valid(a)&&valid(b)&&b>0?100*a/b:null;const sum=(a,b)=>valid(a)&&valid(b)?a+b:null;const debt=sum(v.interest,v.amortization);return {debtService:debt,interestRevenuePct:ratio(v.interest,v.revenue),debtGdpPct:ratio(debt,v.gdp),otherExpenditure:valid(v.expenditure)&&valid(debt)&&v.expenditure>=debt?v.expenditure-debt:null,expenditureExcludingRefinancing:valid(v.expenditure)&&valid(v.refinancing)&&v.expenditure>=v.refinancing?v.expenditure-v.refinancing:null,transferDependencePct:ratio(v.transfers,v.revenue),budgetExecutionPct:ratio(v.paid,v.authorized)};}
const sources=[["Tesouro Nacional / SICONFI","https://siconfi.tesouro.gov.br/"],["Banco Central","https://www.bcb.gov.br/"],["Portal da Transparência","https://portaldatransparencia.gov.br/"],["PNCP","https://pncp.gov.br/"],["Transferegov / Obrasgov","https://www.gov.br/transferegov/pt-br"],["DNIT","https://www.gov.br/dnit/pt-br"],["IBGE","https://www.ibge.gov.br/"]];
g.AtlasFiscal=Object.freeze({calculate,sources});
})(window);
