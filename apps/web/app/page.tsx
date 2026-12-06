"use client";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const links = ["Overview","Procurement","Inventory","Sales","Finance","Vendors","Approvals","Analytics","Audit trail"];
const field:any = {display:"block",width:"100%",padding:11,border:"1px solid #dfe5ef",borderRadius:8,margin:"6px 0 14px",font:"inherit",background:"#fff"};
const label:any = {fontSize:12,fontWeight:600,color:"#536078"};
const btn:any = {border:0,borderRadius:8,padding:"10px 16px",background:"#4968dc",color:"#fff",fontWeight:600,cursor:"pointer"};
const card:any = {background:"#fff",border:"1px solid #e9edf4",borderRadius:12,padding:20,marginBottom:16};

export default function Home(){
 const [token,setToken]=useState("");
 const [email,setEmail]=useState("admin@enterprisex.local");
 const [password,setPassword]=useState("Admin@12345");
 const [active,setActive]=useState("Overview");
 const [data,setData]=useState<any>({});
 const [rows,setRows]=useState<any[]>([]);
 const [products,setProducts]=useState<any[]>([]);
 const [vendors,setVendors]=useState<any[]>([]);
 const [invoices,setInvoices]=useState<any[]>([]);
 const [orders,setOrders]=useState<any[]>([]);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [loading,setLoading]=useState(false);
 const [busy,setBusy]=useState(false);
 const [reload,setReload]=useState(0);

 async function request(path:string,method="GET",body?:any){
   const r=await fetch(API+path,{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},...(body?{body:JSON.stringify(body)}:{})});
   const j=await r.json().catch(()=>({}));
   if(!r.ok) throw new Error(j?.error?.message || j?.message || "Request failed ("+r.status+")");
   return j;
 }

 async function login(e:any){
   e.preventDefault();setLoading(true);setError("");
   try{const r=await fetch(API+"/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});const j=await r.json();if(!r.ok)throw new Error(j?.error?.message||"Login failed");setToken(j.token);}
   catch(x:any){setError(x.message);}
   finally{setLoading(false);}
 }

 useEffect(()=>{
   if(!token)return;
   let live=true;
   async function load(){
     setBusy(true);setError("");
     try{
       const [d,v,p]=await Promise.all([request("/api/dashboard"),request("/api/vendors"),request("/api/products")]);
       if(!live)return;
       setData(d.metrics||{});setVendors(v.data||[]);setProducts(p.data||[]);
       let path="";
       if(active==="Procurement"||active==="Approvals")path="/api/purchase-orders";
       if(active==="Inventory"||active==="Sales")path="/api/products";
       if(active==="Vendors")path="/api/vendors";
       if(active==="Finance")path="/api/invoices";
       if(active==="Analytics")path="/api/reports/summary";
       if(active==="Audit trail")path="/api/audit-logs";
       if(path){const result=await request(path);if(!live)return;setRows(active==="Analytics"?(result.data?[result.data]:[]):(result.data||[]));}
       else setRows([]);
       const inv=await request("/api/invoices");
       if(live)setInvoices(inv.data||[]);
       const po=await request("/api/purchase-orders");
       if(live)setOrders(po.data||[]);
     }catch(x:any){if(live)setError(x.message);}
     finally{if(live)setBusy(false);}
   }
   load();
   return ()=>{live=false;};
 },[token,active,reload]);

 async function submit(path:string,body:any,message:string){
   setBusy(true);setError("");setNotice("");
   try{await request(path,"POST",body);setNotice(message);setReload(x=>x+1);}
   catch(x:any){setError(x.message);}
   finally{setBusy(false);}
 }

 function FormField({name,title,type="text",required=true,step}:any){
   return <label style={label}>{title}<input name={name} type={type} step={step} required={required} style={field}/></label>;
 }
 function SelectField({name,title,items,display}:any){
   return <label style={label}>{title}<select name={name} required style={field}><option value="">Select {title}</option>{items.map((x:any)=><option key={x.id} value={x.id}>{display(x)}</option>)}</select></label>;
 }
 function Table({items}:any){
   if(!items.length)return <p style={{color:"#718096",padding:12}}>No records found yet.</p>;
   const keys=Object.keys(items[0]).filter(k=>!["password_hash","details","request_id"].includes(k)).slice(0,8);
   return <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr>{keys.map(k=><th key={k} style={{textAlign:"left",padding:12,borderBottom:"1px solid #e7ebf2",color:"#718096"}}>{k.replaceAll("_"," ")}</th>)}{active==="Approvals"?<th>Action</th>:null}</tr></thead><tbody>{items.map((item:any,i:number)=><tr key={item.id||i}>{keys.map(k=><td key={k} style={{padding:12,borderBottom:"1px solid #edf0f5"}}>{String(item[k]??"—")}</td>)}{active==="Approvals"?<td><button style={btn} disabled={busy||item.status!=="pending"} onClick={()=>submit("/api/purchase-orders/"+item.id+"/approve",{},"Purchase order approved")}>Approve</button></td>:null}</tr>)}</tbody></table></div>;
 }

 if(!token)return <div className="shell"><aside className="sidebar"><h1 className="brand">Enterprise<span>X</span></h1><p className="subbrand">INTEGRATED ERP PLATFORM</p></aside><main className="main" style={{display:"grid",placeItems:"center",padding:24}}><form className="card" onSubmit={login} style={{width:"min(420px,100%)",padding:32}}><div className="eyebrow">SECURE WORKSPACE</div><h1 className="heading">Welcome back</h1><p className="muted">Sign in to your EnterpriseX command center.</p><label style={label}>Email<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required style={field}/></label><label style={label}>Password<input value={password} onChange={e=>setPassword(e.target.value)} type="password" required style={field}/></label><button className="btn primary" disabled={loading} style={{width:"100%"}}>{loading?"Signing in...":"Sign in"}</button>{error&&<p className="error">{error}</p>}</form></main></div>;

 return <div className="shell">
  <aside className="sidebar">
   <h1 className="brand">Enterprise<span>X</span></h1><p className="subbrand">INTEGRATED ERP PLATFORM</p>
   <div className="navlabel">WORKSPACE</div>
   <nav className="nav">{links.map((n,i)=><button key={n} onClick={()=>{setActive(n);setNotice("");setError("");}} style={{display:"flex",alignItems:"center",gap:12,width:"100%",textAlign:"left",border:0,borderRadius:8,padding:"12px 14px",margin:"3px 0",background:active===n?"#293b5d":"transparent",color:active===n?"#fff":"#b9c5da",cursor:"pointer",font:"inherit"}}><span>{["◫","↗","▦","⌁","＄","♧","✓","▥","◷"][i]}</span>{n}</button>)}</nav>
   <div className="sidefoot">ENTERPRISE EDITION<br/>v1.0.0 · System operational</div>
  </aside>
  <main className="main">
   <header className="topbar"><div className="crumb">Workspace　/　{active}</div><div className="user"><span>Administrator</span><div className="avatar">AD</div></div></header>
   <div className="content">
    <div style={{display:"flex",justifyContent:"space-between",gap:16,flexWrap:"wrap",alignItems:"center",marginBottom:20}}>
     <div><div className="eyebrow">ENTERPRISE RESOURCE PLANNING</div><h1 className="heading">{active==="Overview"?"Good morning, Administrator":active}</h1><p className="muted">Manage your business operations from this workspace.</p></div>
     <div style={{display:"flex",gap:8}}><button style={{...btn,background:"#fff",color:"#26334a",border:"1px solid #e4e8ef"}} onClick={()=>{setToken("");setActive("Overview");}}>Sign out</button><button style={btn} onClick={()=>setReload(x=>x+1)}>↻ Refresh</button></div>
    </div>
    {error&&<div style={{...card,color:"#b42318",background:"#fff5f4"}}>Error: {error}</div>}
    {notice&&<div style={{...card,color:"#087443",background:"#effaf4"}}>✓ {notice}</div>}
    {busy&&<p className="muted">Loading data / processing request...</p>}

    {active==="Overview"&&<>
     <section className="grid">{[["Total products",data.products],["Active vendors",data.vendors],["Open purchase orders",data.openPurchaseOrders],["Invoiced revenue","₹"+Number(data.invoicedRevenue||0).toLocaleString("en-IN")]].map(([k,v])=><div className="card" key={String(k)}><div className="metric-top">{k}</div><div className="metric">{v??"—"}</div><div className="delta">Live database values</div></div>)}</section>
     <section style={card}><h2>Quick actions</h2><div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:14}}>{[["Create purchase order","Procurement"],["Add product","Inventory"],["New sales order","Sales"],["Add vendor","Vendors"],["Review approvals","Approvals"]].map(([a,b])=><button key={a} style={btn} onClick={()=>setActive(b)}>{a} →</button>)}</div></section>
     <section style={card}><h2>Recent inventory</h2><Table items={products.slice(0,8)}/></section>
    </>}

    {active==="Procurement"&&<>
     <section style={card}><h2>Create purchase order</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);submit("/api/purchase-orders",{vendorId:String(f.get("vendorId")),total:Number(f.get("total"))},"Purchase order created and sent for approval");e.currentTarget.reset();}}><SelectField name="vendorId" title="Vendor" items={vendors} display={(v:any)=>v.name}/><FormField name="total" title="Purchase order total" type="number" step="0.01"/><button style={btn} disabled={busy}>Create purchase order</button></form></section>
     <section style={card}><h2>Purchase orders</h2><Table items={rows}/></section>
    </>}

    {active==="Inventory"&&<>
     <section style={card}><h2>Add product</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);submit("/api/products",{sku:String(f.get("sku")),name:String(f.get("name")),category:String(f.get("category")),unitPrice:Number(f.get("unitPrice")),quantity:Number(f.get("quantity")),reorderLevel:Number(f.get("reorderLevel"))},"Product added to inventory");e.currentTarget.reset();}}><FormField name="sku" title="SKU"/><FormField name="name" title="Product name"/><FormField name="category" title="Category"/><FormField name="unitPrice" title="Unit price" type="number" step="0.01"/><FormField name="quantity" title="Opening quantity" type="number"/><FormField name="reorderLevel" title="Reorder level" type="number"/><button style={btn} disabled={busy}>Add product</button></form></section>
     <section style={card}><h2>Receive stock</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);submit("/api/receipts",{productId:String(f.get("productId")),quantity:Number(f.get("quantity")),reference:String(f.get("reference"))},"Stock receipt posted");e.currentTarget.reset();}}><SelectField name="productId" title="Product" items={products} display={(p:any)=>p.name+" ("+p.sku+")"}/><FormField name="quantity" title="Quantity received" type="number"/><FormField name="reference" title="Receipt reference"/><button style={btn} disabled={busy}>Receive stock</button></form></section>
     <section style={card}><h2>Product catalogue</h2><Table items={rows}/></section>
    </>}

    {active==="Sales"&&<>
     <section style={card}><h2>Create sales order</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);submit("/api/sales-orders",{customerName:String(f.get("customerName")),productId:String(f.get("productId")),quantity:Number(f.get("quantity"))},"Sales order posted; stock and invoice updated");e.currentTarget.reset();}}><FormField name="customerName" title="Customer name"/><SelectField name="productId" title="Product" items={products} display={(p:any)=>p.name+" — available "+p.quantity}/><FormField name="quantity" title="Quantity" type="number"/><button style={btn} disabled={busy}>Create sales order</button></form></section>
     <section style={card}><h2>Available products</h2><Table items={rows}/></section>
    </>}

    {active==="Vendors"&&<>
     <section style={card}><h2>Add vendor</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);submit("/api/vendors",{name:String(f.get("name")),email:String(f.get("email")),phone:String(f.get("phone")),taxId:String(f.get("taxId"))},"Vendor created");e.currentTarget.reset();}}><FormField name="name" title="Vendor name"/><FormField name="email" title="Email" type="email" required={false}/><FormField name="phone" title="Phone" required={false}/><FormField name="taxId" title="Tax ID / GSTIN" required={false}/><button style={btn} disabled={busy}>Add vendor</button></form></section>
     <section style={card}><h2>Vendor directory</h2><Table items={rows}/></section>
    </>}

    {active==="Approvals"&&<section style={card}><h2>Purchase order approvals</h2><p className="muted">Pending purchase orders can be approved by an administrator or manager.</p><Table items={rows}/></section>}

    {active==="Finance"&&<>
     <section style={card}><h2>Record invoice payment</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);submit("/api/invoices/"+String(f.get("invoiceId"))+"/payments",{amount:Number(f.get("amount")),reference:String(f.get("reference"))},"Invoice payment recorded");e.currentTarget.reset();}}><SelectField name="invoiceId" title="Invoice" items={invoices.filter((x:any)=>x.status!=="paid"&&x.status!=="void")} display={(x:any)=>x.invoice_number+" — ₹"+x.amount}/><FormField name="amount" title="Exact invoice amount" type="number" step="0.01"/><FormField name="reference" title="Payment reference"/><button style={btn} disabled={busy}>Record payment</button></form></section>
     <section style={card}><h2>Invoices</h2><Table items={rows}/></section>
    </>}

    {active==="Analytics"&&<section style={card}><h2>Business summary report</h2><Table items={rows}/></section>}
    {active==="Audit trail"&&<section style={card}><h2>Audit log</h2><Table items={rows}/></section>}
   </div>
  </main>
 </div>;
}

