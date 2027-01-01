"use client";
import { hqEvent } from "./HqControls";
import { useBillingPanel } from "./useBillingPanel";
import { sandboxApi } from "../lib/billingOrigin.mjs";
import { buyerKey, currentReceipt, pollLiveReturn } from "../lib/liveCheckout";
import { useEffect, useRef, useState } from "react";
import { getAccess, publish } from "./BillingAccount";
import { type Access, memorialWorkspace, activeProject, bindProject, versionKey, projectForWrite, isBillingSandboxOrigin, billingResponse, consumeBillingReturn, pollOrder } from "../lib/billingSandbox";
import { materialCommitment } from "../lib/workspaceId";

const reviewNotice = "This order is under review. Please contact support before retrying.";

const plans: [string,number,string,number][]=[["family",1499,"Family · one print program",1],["shop",1999,"Print Shop · five program versions",5]];
type Order = { workspace_ids:string[];
  id: string; sku: string; status: string; active: boolean; manageable: boolean;
  amount_minor: number; currency: string; created_at: string; paid_until: string | null;
  cancel_at_period_end: boolean;
};

export default function BillingSandbox({product, origin}: {
  product: string; origin: string;
}) {
  const api = process.env.NEXT_PUBLIC_BILLING_ORIGIN;
  const sandbox = api === sandboxApi;
  const session = useRef(0);
  const pendingKey = "billing:pending:" + product;
  const [show,setShow]=useState(false);
  const [email,setEmail]=useState("");
  const [code,setCode]=useState("");
  const [sent,setSent]=useState(false);
  const [token,setToken]=useState("");
  const [orders,setOrders]=useState<Order[]>([]);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [host,setHost]=useState(false);
  const panel = useBillingPanel(host, show, notice, setShow, setNotice);

  useEffect(() => {
    if (!isBillingSandboxOrigin(api) || location.origin !== origin) return;
    setHost(true);
    const controller = new AbortController();
    // Defer consumption until after React's development effect replay.
    const timer = setTimeout(() => {
      const url = new URL(location.href);
      if (url.searchParams.has("billing")) setShow(true);
      if (!consumeBillingReturn(url)) return;
      history.replaceState(history.state, "", url);
      void run(async () => {
        if (!sandbox) return pollLiveReturn(product, info => call("order-status", info), () => controller.signal.aborted, setNotice);
        const sku = sessionStorage.getItem(pendingKey);
        if (!plans.some(([plan]) => plan === sku)) return;
        const key = "billing:test:" + product + ":" + sku;
        const info = JSON.parse(sessionStorage.getItem(key) || "null");
        if (!info) return;
        const status = await pollOrder(async () =>
          (await call("order-status", info)).status, controller.signal);
        if (!status) return;
        if (status === "suspended") {
          setNotice(reviewNotice);
          return;
        }
        if (status === "pending") {
          setNotice("Payment still pending. Check purchases again shortly.");
          return;
        }
        sessionStorage.removeItem(key);
        sessionStorage.removeItem(pendingKey);
        setNotice(status === "paid"
          ? "Payment received. Verify your email to see purchases."
          : "Checkout ended. Try again.");
      });
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [origin, product]);

  async function openOrder(o: Order, existingWorkspace?: string): Promise<Access> {
    const generation = session.current;
    const name = await activeProject();
    const intended = await memorialWorkspace(o.id, name);
    const workspace = existingWorkspace ?? intended;
    if (generation !== session.current) throw Error("Session ended.");
    const limit = plans.find(([sku]) => sku === o.sku)?.[3];
    if (!limit || (!o.workspace_ids.includes(workspace) && o.workspace_ids.length >= limit))
      throw Error("Open the matching memorial or choose an order with an available slot.");
    const commitment = await materialCommitment(name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase());
    const args = {token, id:o.id, sku:o.sku, workspace, commitment};
    if (workspace !== intended && !localStorage.getItem(versionKey({id:o.id, workspace}) + ":project"))
      throw Error("This browser has no project binding for this workspace. Activate a new slot.");
    async function activate() {
      const grant = await call("account/activate", args);
      if (grant.sku !== o.sku || grant.workspace !== workspace)
        throw Error("Invalid access response");
    }
    await activate();
    // Existing workspaces must remain openable to load their saved memorial.
    if (workspace === intended) {
      const projectId = await bindProject(localStorage, { id: o.id, workspace }, name, "activate");
      if (!projectId) throw Error("This workspace belongs to another memorial.");
    }
    if (generation !== session.current) throw Error("Session ended.");
    async function verifySession() {
      if (getAccess() !== access) throw Error("Open the workspace again.");
      try {
        await activate();
      } catch (error) {
        if (getAccess() === access) {
          publish(null);
          setNotice("Access expired. Refresh purchases or sign in again.");
        }
        throw error;
      }
      if (getAccess() !== access) throw Error("Workspace changed. Try again.");
    }
    const access: Access = {
      id:o.id, sku:o.sku, workspace,
      verify(projectName) {
        return projectName === undefined
          ? verifySession()
          : projectForWrite(access, projectName, localStorage, getAccess, verifySession);
      },
      async activateNew() {
        if (getAccess() !== access) throw Error("Open the workspace again.");
        const owned = Array.from(new Set([...o.workspace_ids, workspace]));
        return openOrder({ ...o, workspace_ids: owned });
      },
    };
    publish(access);
    setNotice("Workspace active. Return to the workbench.");
    await refresh(token);
    if (getAccess() !== access) throw Error("Workspace unavailable.");
    return access;
  }
  useEffect(() => {
    if (!token) return;
    const check = () => { void getAccess()?.verify().catch(() => {}); };
    const timer = setInterval(check, 30000);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
      publish(null);
    };
  }, [token]);
  if (!host || !isBillingSandboxOrigin(api)) return null;

  async function call(path:string, args:Record<string, unknown>){
    const generation = session.current;
    const response = await fetch(api+"/v1/"+path,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...args,product}),credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
    if (generation !== session.current) throw Error("Session ended.");
    const value = await billingResponse(response, path, () => {
      reset();
      setShow(true);
      setNotice("Please verify your email again.");
    }, api);
    if (generation !== session.current) throw Error("Session ended.");
    return value;
  }
  async function run(action:()=>Promise<void>){
    setBusy(true);setNotice("");
    try{await action()}catch(e){setNotice(e instanceof Error?e.message:"Please try again.")}finally{setBusy(false)}
  }
  async function checkout(pilot:string){
    if (!token) throw Error("Verify your email before checkout.");
    if (!sandbox) hqEvent("checkout_click");
    const key = sandbox ? "billing:test:"+product+":"+pilot : await buyerKey(product, pilot, email);
    let info=JSON.parse(sessionStorage.getItem(key)||"null");
    if(!info){
      const bytes=crypto.getRandomValues(new Uint8Array(32));
      info={id:crypto.randomUUID(),sku:pilot,claim:btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","")};
      sessionStorage.setItem(key,JSON.stringify(info));
    }else{
      const state=await call("order-status",info).catch(e=>{if(e.message!=="Unknown order")throw e;return {status:"pending"}});
      if (state.status === "suspended") {
        setNotice(reviewNotice);
        return;
      }
      if(state.status==="paid"){sessionStorage.removeItem(key);setNotice("Payment received. Verify your email to see purchases.");return}
      if(["expired","failed","refunded"].includes(state.status)){sessionStorage.removeItem(key);setNotice("Checkout expired. Try again.");return}
    }
    const data=await call("checkout", sandbox ? { ...info, token } : { ...info, token, email });
    const url=new URL(data.url);
    if(data.id!==info.id||url.origin!=="https://checkout.stripe.com")throw Error("Invalid checkout.");
    if (sandbox) sessionStorage.setItem(pendingKey, pilot);
    else sessionStorage.setItem(currentReceipt(product), key);
    if (!sandbox) hqEvent("checkout_open");
    location.assign(url.href);
  }
  async function refresh(key:string){
    const data=await call("account/history",{token:key});
    const current = getAccess();
    if(current&&!data.orders.some((o:Order)=>o.id===current?.id&&o.active))publish(null);
    setOrders(data.orders);
  }
  function reset(){
    session.current += 1;
    publish(null);setOrders([]);setToken("");setSent(false);setCode("");setEmail("");setNotice("");
  }
  return <aside ref={panel} tabIndex={-1} id="billing-account" aria-label={sandbox ? "Sandbox billing" : "Billing"} style={{margin:"20px auto",maxWidth:600,padding:16,color:"#172330",background:"white",border:"1px solid #bbc6d2",borderRadius:12}}>
    <button type="button" aria-expanded={show} onClick={()=>setShow(!show)}>Purchases &amp; subscriptions{sandbox && " · Sandbox"}</button>
    {show&&<div style={{display:"grid",gap:12,paddingTop:12}}>
      {token ? plans.map(([sku,cents,label])=><button key={sku} type="button" disabled={busy} onClick={()=>run(()=>checkout(sku))}>
        {sandbox && "Test "}{label} · US${(cents/100).toFixed(2)} {product==="stocklabel"?"/ month":"once"} + applicable tax
      </button>) : <p>Verify your email to check out or restore purchases.</p>}
      {!token?<form style={{display:"grid",gap:8}} onSubmit={e=>{e.preventDefault();void run(async()=>{
        if(!sent){await call("account/request",{email});setSent(true);setNotice(sandbox ? "Check your test mailbox. Codes expire in 10 minutes." : "Check your email. Codes expire in 10 minutes.");return}
        const data=await call("account/verify",{email,code});setCode("");setToken(data.token);await refresh(data.token);
      })}}>
        <label>Purchase email <input type="email" autoComplete="email" required readOnly={sent} value={email} onChange={e=>setEmail(e.target.value)}/></label>
        {sent&&<label>Verification code <input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" value={code} onChange={e=>setCode(e.target.value)}/></label>}
        <button disabled={busy}>{sent?"Verify email":"Email me a code"}</button>
        {sent&&<button type="button" disabled={busy} onClick={reset}>Start again</button>}
      </form>:<>
        <button type="button" disabled={busy} onClick={()=>run(()=>refresh(token))}>Refresh purchases</button>
        {orders.length===0&&!busy&&!notice&&<p>No purchases found for this product.</p>}
        {orders.map(o=><div key={o.id}>
          <strong>{o.sku} · {o.status}</strong>
          <p>{o.created_at.slice(0,10)} · {o.currency.toUpperCase()} {(o.amount_minor/100).toFixed(2)} before tax · {o.active?"Access active":"Access inactive"}</p>
          {o.paid_until&&<p>{o.cancel_at_period_end?"Ends":"Paid through"} {o.paid_until.slice(0,10)}</p>}
          {o.active&&<div>
            {(o.workspace_ids||[]).map((w,i)=><button type="button" disabled={busy} key={w}
              onClick={()=>run(async()=>{await openOrder(o,w)})}>Open {"workspace "+(i+1)}</button>)}
            {plans.filter(([s])=>s===o.sku).map(([, , ,slots])=>!slots||o.workspace_ids.length<slots?
              <button type="button" key={o.id} disabled={busy} onClick={()=>run(async()=>{
                if (slots && !confirm(`Use one workspace slot for ${await activeProject()}? Local files are not uploaded or backed up.`)) return;
                await openOrder(o);
              })}>{slots?"Activate new ("+(slots-o.workspace_ids.length)+" left)":"Use this plan"}</button>:null)}
          </div>}
          {o.manageable&&<button type="button" disabled={busy} onClick={()=>run(async()=>{
            const data=await call("account/portal",{token,id:o.id});
            const url=new URL(data.url);
            if(url.origin!=="https://billing.stripe.com")throw Error("Invalid portal.");
            location.assign(url.href);
          })}>Manage subscription</button>}
        </div>)}
        <button type="button" disabled={busy} onClick={()=>run(async()=>{try{await call("account/logout",{token})}finally{reset()}})}>Sign out</button>
      </>}
      <span role="status">{busy && (sandbox || !notice) ? "Working…" : notice}</span>
    </div>}
  </aside>;
}
