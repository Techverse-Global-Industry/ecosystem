"use client";
import { useEffect } from "react";
import { useBasket } from "./basket.tsx";

export function ClearBasket() {
  const { clear } = useBasket();
  // Run once after a successful submission.
  useEffect(() => clear(), []);
  return null;
}
