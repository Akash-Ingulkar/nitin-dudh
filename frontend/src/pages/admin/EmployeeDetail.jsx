import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { employeeApi } from '../../services/api'

export default function EmployeeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: employee, isLoading } = useQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeApi.get(id).then(r => r.data),
  })

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" /></div>

  const stats = employee?.stats ?? {}

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="btn-secondary">← Back</button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{employee?.user?.name}</h1>
          <p className="text-gray-500 text-sm">{employee?.employee_code}</p>
        </div>
        <span className={`ml-auto ${employee?.user?.status === 'active' ? 'badge-green' : 'badge-red'}`}>{employee?.user?.status}</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['👥', 'Customers', stats.total_customers],
          ['🥛', 'Allocated Today', `${stats.today_allocated}L`],
          ['✅', 'Delivered Today', `${stats.today_delivered}L`],
          ['📦', 'This Month Deliveries', stats.this_month_deliveries],
        ].map(([icon, label, val]) => (
          <div key={label} className="card text-center">
            <div className="text-2xl mb-1">{icon}</div>
            <div className="text-xl font-bold text-gray-900">{val ?? 0}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Info */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Employee Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {[
            ['Email', employee?.user?.email],
            ['Phone', employee?.user?.phone],
            ['Address', employee?.address],
            ['Joining Date', employee?.joining_date],
          ].map(([k, v]) => (
            <div key={k}>
              <span className="text-gray-500">{k}:</span>
              <span className="ml-2 text-gray-900">{v ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Assigned Customers */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Assigned Customers ({employee?.customers?.length ?? 0})</h2>
        {employee?.customers?.length === 0 ? (
          <p className="text-gray-400 text-sm">No customers assigned.</p>
        ) : (
          <div className="space-y-2">
            {employee?.customers?.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-sm text-gray-900">{c.user?.name}</p>
                  <p className="text-xs text-gray-400">{c.user?.phone}</p>
                </div>
                <span className="text-sm text-gray-500">{c.daily_liters}L/day</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
