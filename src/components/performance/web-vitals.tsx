"use client";

import { useReportWebVitals } from "next/web-vitals";

import { logger } from "@/lib/logger";

/**
 * Reports Core Web Vitals so slow pages can be found in production logs.
 * Only the metric name, value, rating, id, and navigation type are logged.
 */
export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    logger.info("Web vital", {
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      id: metric.id,
      navigationType: metric.navigationType,
    });
  });

  return null;
}
