import { useEffect, useState } from 'react';
import { getPriceHistory } from '../../services/market.service';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function PriceChart({ commodity, market }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    async function fetchHistory() {
      try {
        const history = await getPriceHistory(commodity, market, 30);
        const list = Array.isArray(history) ? history : history?.data || [];
        setData(list.map((d) => ({ date: d.price_date, price: d.modal_price })));
      } catch (err) {
        console.error('Error fetching price history:', err);
        setData([]);
      }
    }
    fetchHistory();
  }, [commodity, market]);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="date" stroke="var(--chart-axis)" fontSize={12} />
        <YAxis stroke="var(--chart-axis)" fontSize={12} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'var(--chart-tooltip-bg)',
            border: '1px solid var(--border-strong)',
            borderRadius: '12px',
            color: 'var(--chart-tooltip-text)',
          }}
          labelStyle={{ color: 'var(--chart-tooltip-text)', fontWeight: 600 }}
        />
        <Line
          type="monotone"
          dataKey="price"
          stroke="var(--chart-line)"
          strokeWidth={2.5}
          dot={{ fill: 'var(--chart-line)', r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
