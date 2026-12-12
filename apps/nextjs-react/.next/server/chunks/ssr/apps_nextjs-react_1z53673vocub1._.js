module.exports=[(()=>{"use strict";return[81813,a=>{var b=a.i(56806),c=a.i(26795);let d=`{
  "title": "Energy flows",
  "nodeWidth": 18,
  "nodePadding": 24,
  "data": {
    "nodes": [
      { "id": "Solar", "name": "Solar" },
      { "id": "Wind", "name": "Wind" },
      { "id": "Gas", "name": "Gas" },
      { "id": "Grid", "name": "Grid" },
      { "id": "Homes", "name": "Homes" },
      { "id": "Industry", "name": "Industry" }
    ],
    "links": [
      { "source": "Solar", "target": "Grid", "value": 34 },
      { "source": "Wind", "target": "Grid", "value": 28 },
      { "source": "Gas", "target": "Grid", "value": 18 },
      { "source": "Grid", "target": "Homes", "value": 52 },
      { "source": "Grid", "target": "Industry", "value": 28 }
    ]
  }
}`;a.s(["default",0,function(){return(0,b.jsxs)("main",{children:[(0,b.jsxs)("section",{className:"stage",children:[(0,b.jsx)("h2",{children:"Sankey chart"}),(0,b.jsxs)("p",{className:"ssr-note",children:["This ",(0,b.jsx)("code",{children:"<mc-sankey-chart>"})," host — including its declarative config — is rendered by the ",(0,b.jsx)("strong",{children:"server"})," into the initial HTML (view source to see it). The client bundle only bootstraps the library and upgrades the element after hydration."]}),(0,b.jsx)("div",{className:"chart-box",children:(0,b.jsx)("mc-sankey-chart",{id:"sankey",config:d})})]}),(0,b.jsx)(c.LiveConfigPanel,{chartId:"sankey",initialConfig:d})]})}])},41501,a=>{let b=(0,a.i(27537).registerClientReference)(function(){throw Error("Attempted to call LiveConfigPanel() from the server but LiveConfigPanel is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.")},"[project]/apps/nextjs-react/components/LiveConfigPanel.tsx","LiveConfigPanel");a.s(["LiveConfigPanel",0,b])},26795,a=>{var b=a.i(41501);a.n(b)}]})(),20507,function(a){a.n(a.i(81813))}];

//# sourceMappingURL=apps_nextjs-react_1z53673vocub1._.js.map