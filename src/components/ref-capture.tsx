"use client";

import { useEffect } from "react";
import { captureRef } from "@/lib/referral-client";

export function RefCapture() {
  useEffect(captureRef, []);
  return null;
}
