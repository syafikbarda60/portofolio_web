"use client";

import React from "react";
import CountUp from "@/components/reactbits/CountUp";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * A counting numeral that lands on its value immediately when the reader has
 * asked for reduced motion.
 */
export function Figure({
  to,
  duration = 1.7,
  start = true,
  className,
}: {
  to: number;
  duration?: number;
  /** Hold the count until this turns true (it still waits to be on screen). */
  start?: boolean;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <span className={className}>{to}</span>;
  }

  return <CountUp to={to} duration={duration} startWhen={start} className={className} />;
}
