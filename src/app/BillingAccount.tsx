"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";

import type { Access } from "../lib/billingSandbox";

let current: Access | null = null;
const listeners = new Set<() => void>();
export function publish(value: Access | null) {
  current = value;
  listeners.forEach(fn => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export const getAccess = () => current;
export function useAccess() {
  return useSyncExternalStore(subscribe, getAccess, () => null);
}

const BillingSandbox = process.env.NEXT_PUBLIC_BILLING_SANDBOX
  ? lazy(() => import("./BillingSandbox"))
  : null;

export default function BillingAccount(props: { product: string; origin: string }) {
  if (!BillingSandbox) return null;
  return <Suspense fallback={null}><BillingSandbox {...props} /></Suspense>;
}
