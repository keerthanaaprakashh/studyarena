import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

function WeekChart({ data }) {
  return (
    <div className="mt-8">
      <h2 className="text-left font-semibold mb-3">Last 7 days (minutes)</h2>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data}>
          <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" fontSize={12} width={32} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: '#1e293b' }}
            contentStyle={{ background: '#0f172a', border: 'none' }}
          />
          <Bar dataKey="minutes" fill="#7c3aed" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default WeekChart