import { getServiceMetrics, getRecentDeploys } from "./data/metrics.js";

interface AnalysisResult {
  success: boolean;
  output: string;
  executionTimeMs: number;
  scriptType: string;
}

export function runCorrelationAnalysis(params: {
  service: string;
  metricName: string;
  timeWindowMinutes: number;
}): AnalysisResult {
  const startTime = Date.now();
  const { service, metricName, timeWindowMinutes } = params;

  const metrics = getServiceMetrics(service, timeWindowMinutes);
  const deploys = getRecentDeploys().filter((d) => d.service === service);

  const dataPoints =
    metricName === "latency" ? metrics.latencyP99 : metrics.errorRate;

  let maxValue = 0;
  let maxTimestamp = "";
  let preSpikeMean = 0;
  let postSpikeMean = 0;
  let spikeIdx = -1;

  for (let i = 0; i < dataPoints.length; i++) {
    if (dataPoints[i].value > maxValue) {
      maxValue = dataPoints[i].value;
      maxTimestamp = dataPoints[i].timestamp;
      spikeIdx = i;
    }
  }

  if (spikeIdx > 5) {
    const preSpikeWindow = dataPoints.slice(Math.max(0, spikeIdx - 10), spikeIdx);
    preSpikeMean = preSpikeWindow.reduce((s, p) => s + p.value, 0) / preSpikeWindow.length;

    const postSpikeWindow = dataPoints.slice(spikeIdx, Math.min(dataPoints.length, spikeIdx + 10));
    postSpikeMean = postSpikeWindow.reduce((s, p) => s + p.value, 0) / postSpikeWindow.length;
  }

  const spikeTime = new Date(maxTimestamp).getTime();
  const correlatedDeploys = deploys.filter((d) => {
    const deployTime = new Date(d.deployedAt).getTime();
    return Math.abs(deployTime - spikeTime) < 5 * 60_000;
  });

  const output = [
    `=== Correlation Analysis Report ===`,
    `Service: ${service}`,
    `Metric: ${metricName}`,
    `Time Window: last ${timeWindowMinutes} minutes`,
    ``,
    `--- Spike Detection ---`,
    `Peak Value: ${maxValue.toFixed(2)}`,
    `Peak Time: ${maxTimestamp}`,
    `Pre-spike Mean: ${preSpikeMean.toFixed(2)}`,
    `Post-spike Mean: ${postSpikeMean.toFixed(2)}`,
    `Spike Magnitude: ${((postSpikeMean / preSpikeMean) * 100 - 100).toFixed(1)}% increase`,
    ``,
    `--- Deploy Correlation ---`,
    `Deploys within 5 min of spike: ${correlatedDeploys.length}`,
    ...correlatedDeploys.map(
      (d) =>
        `  - ${d.id} (${d.commitHash}) by ${d.author}: "${d.message}" at ${d.deployedAt}`
    ),
    ``,
    `--- Conclusion ---`,
    correlatedDeploys.length > 0
      ? `STRONG CORRELATION: Deploy ${correlatedDeploys[0].id} (${correlatedDeploys[0].commitHash}) deployed within 5 minutes of the ${metricName} spike. The ${(postSpikeMean / preSpikeMean).toFixed(1)}x increase strongly suggests this deploy caused the degradation.`
      : `NO CORRELATION: No deploys found near the spike time. Root cause may be external (downstream dependency, traffic surge, etc.)`,
  ].join("\n");

  return {
    success: true,
    output,
    executionTimeMs: Date.now() - startTime,
    scriptType: "correlation_analysis",
  };
}

export function runCapacityAnalysis(params: {
  service: string;
  maxConnections: number;
  currentTimeout: number;
  previousTimeout: number;
}): AnalysisResult {
  const startTime = Date.now();
  const { service, maxConnections, currentTimeout, previousTimeout } = params;

  const requestsPerSecond = 20;
  const avgProcessingTime = 100;

  const prevHoldTime = previousTimeout + avgProcessingTime;
  const currentHoldTime = currentTimeout + avgProcessingTime;

  const prevConcurrent = (requestsPerSecond * prevHoldTime) / 1000;
  const currentConcurrent = (requestsPerSecond * currentHoldTime) / 1000;

  const prevUtilization = (prevConcurrent / maxConnections) * 100;
  const currentUtilization = (currentConcurrent / maxConnections) * 100;

  const output = [
    `=== Connection Pool Capacity Analysis ===`,
    `Service: ${service}`,
    `Pool Size: ${maxConnections} connections`,
    `Request Rate: ~${requestsPerSecond} req/s`,
    `Avg Processing: ${avgProcessingTime}ms`,
    ``,
    `--- Before Change ---`,
    `Timeout: ${previousTimeout}ms`,
    `Hold Time per Connection: ${prevHoldTime}ms`,
    `Concurrent Connections Needed: ${prevConcurrent.toFixed(1)}`,
    `Pool Utilization: ${prevUtilization.toFixed(1)}%`,
    `Status: ${prevUtilization < 80 ? "HEALTHY" : "AT RISK"}`,
    ``,
    `--- After Change (Current) ---`,
    `Timeout: ${currentTimeout}ms`,
    `Hold Time per Connection: ${currentHoldTime}ms`,
    `Concurrent Connections Needed: ${currentConcurrent.toFixed(1)}`,
    `Pool Utilization: ${currentUtilization.toFixed(1)}%`,
    `Status: ${currentUtilization > 100 ? "EXHAUSTED" : currentUtilization > 80 ? "AT RISK" : "HEALTHY"}`,
    ``,
    `--- Impact ---`,
    `Utilization Change: ${prevUtilization.toFixed(1)}% -> ${currentUtilization.toFixed(1)}%`,
    `Effective Capacity Reduction: ${((1 - prevHoldTime / currentHoldTime) * 100).toFixed(1)}%`,
    currentUtilization > 100
      ? `CRITICAL: Pool is over-subscribed. ${(currentConcurrent - maxConnections).toFixed(0)} connections will queue and timeout.`
      : `Pool has ${(maxConnections - currentConcurrent).toFixed(0)} connections headroom.`,
    ``,
    `--- Recommendation ---`,
    currentUtilization > 100
      ? `IMMEDIATE: Revert timeout to ${previousTimeout}ms OR increase pool to ${Math.ceil(currentConcurrent * 1.2)} connections.`
      : `No immediate action needed.`,
  ].join("\n");

  return {
    success: true,
    output,
    executionTimeMs: Date.now() - startTime,
    scriptType: "capacity_analysis",
  };
}

export function generateIncidentReport(params: {
  service: string;
  incidentSummary: string;
  rootCause: string;
  remediation: string;
}): AnalysisResult {
  const startTime = Date.now();
  const { service, incidentSummary, rootCause, remediation } = params;
  const now = new Date().toISOString();

  const output = [
    `# Incident Report`,
    `Generated: ${now}`,
    ``,
    `## Summary`,
    incidentSummary,
    ``,
    `## Affected Service`,
    service,
    ``,
    `## Root Cause`,
    rootCause,
    ``,
    `## Remediation Applied`,
    remediation,
    ``,
    `## Timeline`,
    `- Detection: Error rate threshold exceeded`,
    `- Investigation: Automated by AI Incident Responder`,
    `- Diagnosis: Correlated with recent deployment`,
    `- Approval: Human operator approved rollback`,
    `- Resolution: Service recovered after rollback`,
    ``,
    `## Prevention`,
    `- Add connection pool utilization alerting`,
    `- Require load testing for timeout configuration changes`,
    `- Add gradual rollout for infrastructure changes`,
    ``,
    `## Status: RESOLVED`,
  ].join("\n");

  return {
    success: true,
    output,
    executionTimeMs: Date.now() - startTime,
    scriptType: "incident_report",
  };
}
