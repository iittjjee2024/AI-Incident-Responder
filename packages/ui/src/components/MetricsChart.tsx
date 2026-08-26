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
      <div className="glass-card p-5">
        <div className="h-32 bg-surface-2/50 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Activity className="w-4 h-4 text-cyan-400" />
        <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          Live Metrics
        </h3>
        <span className="ml-auto text-[10px] text-gray-600 font-mono">{service}</span>
      </div>

      <div className="space-y-4">
        <SparklinePanel label="Error Rate" data={errorRate} color="#ef4444" threshold={1.0} unit="%" />
        <SparklinePanel label="P99 Latency" data={latency} color="#f97316" threshold={500} unit="ms" />
      </div>
    </div>
  );
}

function SparklinePanel({ label, data, color, threshold, unit }: {
  label: string;
  data: MetricDataPoint[];
  color: string;
  threshold: number;
  unit: string;
}) {
  if (data.length === 0) return null;

  const values = data.map((d) => d.value);
  const currentValue = values[values.length - 1];
  const isAboveThreshold = currentValue > threshold;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] text-gray-500 font-medium">{label}</span>
        <div className="flex items-baseline gap-1">
          <span className="text-base font-bold" style={{ color: isAboveThreshold ? color : "#6b7280" }}>
            {currentValue.toFixed(1)}
          </span>
          <span className="text-[10px] text-gray-600">{unit}</span>
          {isAboveThreshold && <TrendingUp className="w-3 h-3 ml-1" style={{ color }} />}
        </div>
      </div>
      <Sparkline values={values} color={color} threshold={threshold} />
    </div>
  );
}

function Sparkline({ values, color, threshold }: { values: number[]; color: string; threshold: number }) {
  const width = 320;
  const height = 40;
  const padding = 2;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxVal = Math.max(...values, threshold * 1.2);
  const xStep = chartWidth / (values.length - 1);

  const points = values.map((v, i) => {
    const x = padding + i * xStep;
    const y = padding + chartHeight - (v / maxVal) * chartHeight;
    return `${x},${y}`;
  });

  const fillPoints = [
    `${padding},${padding + chartHeight}`,
    ...points,
    `${padding + chartWidth},${padding + chartHeight}`,
  ].join(" ");

  const thresholdY = padding + chartHeight - (threshold / maxVal) * chartHeight;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-10" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={fillPoints} fill={`url(#grad-${color})`} />
      <line x1={padding} y1={thresholdY} x2={padding + chartWidth} y2={thresholdY} stroke="#374151" strokeWidth="0.5" strokeDasharray="4,4" />
      <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={padding + (values.length - 1) * xStep} cy={padding + chartHeight - (values[values.length - 1] / maxVal) * chartHeight} r="3" fill={color} />
    </svg>
  );
}

function generateSimulatedErrorRate(): MetricDataPoint[] {
  const now = Date.now();
  return Array.from({ length: 61 }, (_, i) => ({
    timestamp: new Date(now - (60 - i) * 60_000).toISOString(),
    value: i >= 45 ? 3.5 + Math.random() * 1.5 : 0.5 + (Math.random() - 0.5) * 0.1,
  }));
}

function generateSimulatedLatency(): MetricDataPoint[] {
  const now = Date.now();
  return Array.from({ length: 61 }, (_, i) => ({
    timestamp: new Date(now - (60 - i) * 60_000).toISOString(),
    value: i >= 45 ? 700 + Math.random() * 250 : 180 + (Math.random() - 0.5) * 30,
  }));
}
