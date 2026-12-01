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
          <XAxis dataKey="day" stroke="var(--color-slate-400)" fontSize={12} />
          <YAxis
            stroke="var(--color-slate-400)"
            fontSize={12}
            width={32}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--color-slate-800)' }}
            contentStyle={{
              background: 'var(--color-slate-900)',
              border: '1px solid var(--color-slate-700)',
              borderRadius: 8,
            }}
          />
          <Bar dataKey="minutes" fill="var(--chart)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default WeekChart