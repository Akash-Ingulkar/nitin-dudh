import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { customerApi } from '../../services/api'

export default function CustomerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customerApi.get(id).then(r => r.data),
  })

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" /></div>

  const stats = customer?.stats ?? {}

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="btn-secondary">← Back</button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{customer?.user?.name}</h1>
          <p className="text-gray-500 text-sm">{customer?.user?.email}</p>
        </div>
        <span className={`ml-auto ${customer?.account_status === 'active' ? 'badge-green' : 'badge-red'}`}>{customer?.account_status}</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          ['📦', 'Total Deliveries', stats.total_deliveries],
          ['⚠️', 'Outstanding Balance', `₹${stats.outstanding_balance ?? 0}`],
          ['🥛', 'This Month Liters', `${stats.this_month_liters ?? 0}L`],
        ].map(([icon, label, val]) => (
          <div key={label} className="card text-center">
            <div className="text-2xl mb-1">{icon}</div>
            <div className="text-xl font-bold text-gray-900">{val ?? 0}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Customer Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {[
            ['Phone', customer?.user?.phone],
            ['Address', customer?.address],
            ['Assigned Employee', customer?.employee?.user?.name ?? 'Not assigned'],
            ['Daily Liters', `${customer?.daily_liters}L`],
            ['Notes', customer?.notes],
          ].map(([k, v]) => (
            <div key={k}>
              <span className="text-gray-500">{k}:</span>
              <span className="ml-2 text-gray-900">{v ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Recent Bills</h2>
        {!customer?.bills?.length ? (
          <p className="text-gray-400 text-sm">No bills yet.</p>
        ) : (
          <div className="space-y-2">
            {customer.bills.map(bill => (
              <div key={bill.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-sm">{bill.billing_month}</p>
                  <p className="text-xs text-gray-400">{bill.total_liters}L × ₹{bill.rate_per_liter}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm">₹{bill.grand_total}</p>
                  <span className={bill.status === 'paid' ? 'badge-green' : bill.status === 'partially_paid' ? 'badge-yellow' : 'badge-red'}>{bill.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
