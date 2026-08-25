import { useEffect, useState } from "react";
import { TrendingUp, Activity } from "lucide-react";

interface MetricDataPoint {
  timestamp: string;
  value: number;
}

interface MetricsChartProps {
  service: string;
  visible: boolean;
}

export function MetricsChart({ service, visible }: MetricsChartProps) {
  const [errorRate, setErrorRate] = useState<MetricDataPoint[]>([]);
  const [latency, setLatency] = useState<MetricDataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!visible) return;

    async function fetchMetrics() {
      try {
        const res = await fetch(`/api/metrics/${service}`);
        if (res.ok) {
          const data = await res.json();
          setErrorRate(data.errorRate || []);
          setLatency(data.latencyP99 || []);
        } else {
          setErrorRate(generateSimulatedErrorRate());
          setLatency(generateSimulatedLatency());
        }
      } catch {
        setErrorRate(generateSimulatedErrorRate());
        setLatency(generateSimulatedLatency());
      }
      setLoading(false);
    }

    fetchMetrics();
  }, [service, visible]);

  if (!visible) return null;

  if (loading) {
    return (
      <div className="glass-card p-5 animate-pulse">
        <div className="h-32 bg-surface-2 rounded" />
      </div>
    );
  }

  return (
    <div className="glass-card p-5 space-y-4">
      <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider flex items-center gap-2">
        <Activity className="w-3.5 h-3.5" />
        Service Metrics — {service}
      </h3>

      <div className="grid grid-cols-1 gap-4">
        <SparklinePanel
          label="Error Rate (%)"
          data={errorRate}
          color="#ef4444"
          threshold={1.0}
          unit="%"
        />
        <SparklinePanel
          label="P99 Latency (ms)"
          data={latency}
          color="#f97316"
          threshold={500}
          unit="ms"
        />
      </div>
    </div>
  );
}

interface SparklinePanelProps {
  label: string;
  data: MetricDataPoint[];
  color: string;
  threshold: number;
  unit: string;
}

function SparklinePanel({ label, data, color, threshold, unit }: SparklinePanelProps) {
  if (data.length === 0) return null;

  const values = data.map((d) => d.value);
  const currentValue = values[values.length - 1];
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const isAboveThreshold = currentValue > threshold;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-gray-500">{label}</span>
        <div className="flex items-baseline gap-1">
          <span
            className="text-lg font-semibold"
            style={{ color: isAboveThreshold ? color : "#9ca3af" }}
          >
            {currentValue.toFixed(1)}
          </span>
          <span className="text-xs text-gray-500">{unit}</span>
          {isAboveThreshold && (
            <TrendingUp className="w-3.5 h-3.5 ml-1" style={{ color }} />
          )}
        </div>
      </div>

      <Sparkline
        values={values}
        color={color}
        threshold={threshold}
        width={320}
        height={48}
      />

      <div className="flex items-center justify-between text-xs text-gray-600">
        <span>{formatTime(data[0]?.timestamp)}</span>
        <span className="text-gray-500">
          threshold: {threshold}
          {unit}
        </span>
        <span>{formatTime(data[data.length - 1]?.timestamp)}</span>
      </div>
    </div>
  );
}

interface SparklineProps {
  values: number[];
  color: string;
  threshold: number;
  width: number;
  height: number;
}

function Sparkline({ values, color, threshold, width, height }: SparklineProps) {
  const padding = 2;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxVal = Math.max(...values, threshold * 1.2);
  const minVal = 0;

  const xStep = chartWidth / (values.length - 1);

  const points = values.map((v, i) => {
    const x = padding + i * xStep;
    const y = padding + chartHeight - ((v - minVal) / (maxVal - minVal)) * chartHeight;
    return `${x},${y}`;
  });

  const polyline = points.join(" ");

  const fillPoints = [
    `${padding},${padding + chartHeight}`,
    ...points,
    `${padding + chartWidth},${padding + chartHeight}`,
  ].join(" ");

  const thresholdY =
    padding + chartHeight - ((threshold - minVal) / (maxVal - minVal)) * chartHeight;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-12"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <polygon
        points={fillPoints}
        fill={`url(#grad-${color})`}
      />

      <line
        x1={padding}
        y1={thresholdY}
        x2={padding + chartWidth}
        y2={thresholdY}
        stroke="#374151"
        strokeWidth="0.5"
        strokeDasharray="3,3"
      />

      <polyline
        points={polyline}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {values.length > 0 && (
        <circle
          cx={padding + (values.length - 1) * xStep}
          cy={
            padding +
            chartHeight -
            ((values[values.length - 1] - minVal) / (maxVal - minVal)) * chartHeight
          }
          r="2.5"
          fill={color}
        />
      )}
    </svg>
  );
}

function formatTime(timestamp?: string): string {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function generateSimulatedErrorRate(): MetricDataPoint[] {
  const now = Date.now();
  const points: MetricDataPoint[] = [];

  for (let i = 60; i >= 0; i--) {
    const ts = new Date(now - i * 60_000).toISOString();
    let value = 0.5 + (Math.random() - 0.5) * 0.1;

    if (i <= 15) {
      value = 3.5 + Math.random() * 1.5;
    }

    points.push({ timestamp: ts, value: Math.max(0, value) });
  }
  return points;
}

function generateSimulatedLatency(): MetricDataPoint[] {
  const now = Date.now();
  const points: MetricDataPoint[] = [];

  for (let i = 60; i >= 0; i--) {
    const ts = new Date(now - i * 60_000).toISOString();
    let value = 180 + (Math.random() - 0.5) * 30;

    if (i <= 15) {
      value = 700 + Math.random() * 250;
    }

    points.push({ timestamp: ts, value: Math.max(0, value) });
  }
  return points;
}
