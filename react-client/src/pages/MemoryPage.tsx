import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Card, CardContent, Typography } from '@mui/material';
import Chart from 'chart.js/auto';

type Props = { username: string };

const MAX_POINTS = 60; // show last 10 minutes (10s interval)

function MemoryPage({ username }: Props) {
  const [currentMb, setCurrentMb] = useState<string>('0.00');
  const [labels, setLabels] = useState<string[]>([]);
  const [values, setValues] = useState<number[]>([]);
  const esRef = useRef<EventSource | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const es = new EventSource('/resources/monitoring/memory');
    esRef.current = es;

    const onMemory = (e: MessageEvent) => {
      const mbStr = e.data;
      setCurrentMb(mbStr);
      const mb = parseFloat(mbStr);
      const ts = new Date();
      const label = ts.toLocaleTimeString();

      setLabels((prev) => {
        const next = [...prev, label];
        return next.slice(-MAX_POINTS);
      });
      setValues((prev) => {
        const next = [...prev, mb];
        return next.slice(-MAX_POINTS);
      });
    };

    es.addEventListener('memory', onMemory as EventListener);
    es.onerror = () => {
      // rely on browser's default automatic SSE reconnect
    };

    return () => {
      es.removeEventListener('memory', onMemory as EventListener);
      es.close();
    };
  }, []);

  const data = useMemo(() => ({
    labels,
    datasets: [
      {
        label: 'Used Memory (MB)',
        data: values,
        fill: false,
        borderColor: '#42A5F5',
        tension: 0.2,
        pointRadius: 2
      }
    ]
  }), [labels, values]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true },
      tooltip: { enabled: true }
    },
    scales: {
      y: {
        title: { display: true, text: 'MB' },
        beginAtZero: true
      },
      x: {
        title: { display: true, text: 'Time' }
      }
    }
  }), []);

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current = new Chart(canvasRef.current, { type: 'line', data, options });
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!chartRef.current) return;
    chartRef.current.data = data;
    chartRef.current.update();
  }, [data]);

  return (
    <Box sx={{ p: 3 }}>
      <Card elevation={2}>
        <CardContent>
          <Typography variant="h5" component="h1">System Memory</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Streaming for {username}
          </Typography>
          <Typography sx={{ mb: 3 }}>
            <Box component="span" color="text.secondary">Current: </Box>
            <Box component="strong">{currentMb} MB</Box>
          </Typography>
          <Box sx={{ position: 'relative', height: 'calc(100vh - 300px)', minHeight: 400, width: '100%' }}>
            <canvas ref={canvasRef} />
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export default MemoryPage;
