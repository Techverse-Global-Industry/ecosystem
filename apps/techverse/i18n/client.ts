"use client";
import { useLocale } from "@techverse/ui";
import { MESSAGES } from "./messages.ts";

/** Messages for client components, in the language the root layout set. */
export const useT = () => MESSAGES[useLocale()];
