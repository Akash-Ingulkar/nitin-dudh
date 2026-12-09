import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { returnMilkApi } from '../../services/api'
import { toast } from 'react-toastify'
import { format, parseISO } from 'date-fns'

const STATUS_STYLE = {
  pending:  { bg: '#fff3cd', color: '#92400e', label: 'Pending' },
  approved: { bg: '#d1f7e0', color: '#15803d', label: 'Approved' },
  rejected: { bg: '#fde2e2', color: '#b91c1c', label: 'Rejected' },
}

export default function ReturnRequestsPage() {
  const [tab, setTab] = useState('review') // 'review' | 'report'

  return (
    <>
      {/* ── Page Header ─────────────────────────────── */}
      <div className="d-flex align-items-center mb-4">
        <div>
          <h4 className="mb-1 fw-bold">Milk Return Requests</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                <a href="/admin/dashboard"><i className="bi bi-house-door"></i></a>
              </li>
              <li className="breadcrumb-item active">Return Requests</li>
            </ol>
          </nav>
        </div>
      </div>

      {/* ── Tabs ────────────────────────────────────── */}
      <ul className="nav nav-pills mb-4">
        <li className="nav-item">
          <button className={`nav-link ${tab === 'review' ? 'active' : ''}`} onClick={() => setTab('review')}>
            <i className="bi bi-card-checklist me-1"></i>Review Requests
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${tab === 'report' ? 'active' : ''}`} onClick={() => setTab('report')}>
            <i className="bi bi-bar-chart-fill me-1"></i>Return Report
          </button>
        </li>
      </ul>

      {tab === 'review' ? <ReviewTab /> : <ReportTab />}
    </>
  )
}

/* ────────────────────────────────────────────────────────────────────────
   Review tab — approve / reject pending requests
   ──────────────────────────────────────────────────────────────────────── */
function ReviewTab() {
  const [status, setStatus] = useState('pending')
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['return-requests', status],
    queryFn: () => returnMilkApi.list(status ? { status } : {}).then(r => r.data),
  })

  const approveMutation = useMutation({
    mutationFn: ({ id, admin_note }) => returnMilkApi.approve(id, { admin_note }),
    onSuccess: () => {
      toast.success('Return request approved — allocation adjusted.')
      queryClient.invalidateQueries({ queryKey: ['return-requests'] })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to approve'),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, admin_note }) => returnMilkApi.reject(id, { admin_note }),
    onSuccess: () => {
      toast.success('Return request rejected.')
      queryClient.invalidateQueries({ queryKey: ['return-requests'] })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to reject'),
  })

  const requests = data ?? []

  const formatTime = (ts) => {
    if (!ts) return '—'
    try {
      const normalized = ts.includes('Z') || ts.includes('+') ? ts : ts.trim().replace(' ', 'T') + 'Z'
      return format(parseISO(normalized), 'dd MMM, hh:mm a')
    } catch { return ts }
  }

  return (
    <>
      {/* ── Status filter ───────────────────────────── */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body py-3 d-flex align-items-center gap-2">
          <i className="bi bi-funnel text-primary fs-5"></i>
          <label className="fw-semibold mb-0">Status</label>
          <select className="form-select" style={{ maxWidth: 200 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="">All</option>
          </select>
        </div>
      </div>

      {/* ── Requests list ───────────────────────────── */}
      {isLoading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary"></div>
        </div>
      ) : requests.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5 text-muted">
            <i className="bi bi-inbox fs-1 d-block mb-2"></i>
            No {status || ''} return requests found.
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {requests.map(r => (
            <div key={r.id} className="col-12 col-md-6 col-lg-4">
              <RequestCard
                request={r}
                formatTime={formatTime}
                onApprove={(note) => approveMutation.mutate({ id: r.id, admin_note: note })}
                onReject={(note) => rejectMutation.mutate({ id: r.id, admin_note: note })}
                approving={approveMutation.isPending && approveMutation.variables?.id === r.id}
                rejecting={rejectMutation.isPending && rejectMutation.variables?.id === r.id}
              />
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function RequestCard({ request: r, formatTime, onApprove, onReject, approving, rejecting }) {
  const [note, setNote] = useState('')
  const style = STATUS_STYLE[r.status]

  return (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <div className="fw-bold">{r.employee?.user?.name ?? 'Employee'}</div>
            <div className="text-muted small">{r.employee?.employee_code}</div>
          </div>
          <span className="badge rounded-pill" style={{ background: style.bg, color: style.color }}>
            {style.label}
          </span>
        </div>

        <div className="text-muted small mb-2">
          <i className="bi bi-calendar3 me-1"></i>
          {r.allocation_date} &nbsp;·&nbsp; requested {formatTime(r.created_at)}
        </div>

        <div className="d-flex gap-2 mb-2">
          <span className="badge rounded-pill" style={{ background: '#fef9c3', color: '#92400e' }}>
            🐄 {Number(r.cow_liters).toFixed(1)} L
          </span>
          <span className="badge rounded-pill" style={{ background: '#ede9fe', color: '#7c3aed' }}>
            🐃 {Number(r.buffalo_liters).toFixed(1)} L
          </span>
          <span className="badge rounded-pill bg-light text-dark border">
            Total {Number(r.total_liters).toFixed(1)} L
          </span>
        </div>

        {r.reason && (
          <div className="rounded px-2 py-1 small text-muted mb-2" style={{ background: '#f8fafc', border: '1px dashed #e2e8f0' }}>
            <i className="bi bi-chat-left-text me-1"></i>{r.reason}
          </div>
        )}

        {r.status === 'pending' ? (
          <>
            <input
              type="text"
              className="form-control form-control-sm mb-2"
              placeholder="Admin note (optional)"
              value={note}
              onChange={e => setNote(e.target.value)}
            />
            <div className="d-flex gap-2">
              <button className="btn btn-success btn-sm flex-fill" disabled={approving || rejecting}
                onClick={() => onApprove(note || null)}>
                {approving ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-check-lg"></i> Approve</>}
              </button>
              <button className="btn btn-outline-danger btn-sm flex-fill" disabled={approving || rejecting}
                onClick={() => onReject(note || null)}>
                {rejecting ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-x-lg"></i> Reject</>}
              </button>
            </div>
          </>
        ) : (
          <div className="text-muted small">
            Reviewed by {r.reviewer?.name ?? '—'} on {formatTime(r.reviewed_at)}
            {r.admin_note && <div className="mt-1">Note: {r.admin_note}</div>}
          </div>
        )}
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────────────────────────
   Report tab — totals & per-employee, date-wise breakdown of approved returns
   ──────────────────────────────────────────────────────────────────────── */
function ReportTab() {
  const [from, setFrom] = useState(format(new Date().setDate(1), 'yyyy-MM-dd'))
  const [to, setTo]     = useState(format(new Date(), 'yyyy-MM-dd'))

  const { data, isLoading } = useQuery({
    queryKey: ['return-milk-report', from, to],
    queryFn: () => returnMilkApi.report({ from, to }).then(r => r.data),
  })

  const summary    = data?.summary ?? { total_requests: 0, total_liters: 0, total_cow: 0, total_buffalo: 0 }
  const byEmployee = data?.by_employee ?? []
  const requests   = data?.requests ?? []

  return (
    <>
      {/* ── Date range ──────────────────────────────── */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body py-3 d-flex align-items-center gap-3 flex-wrap">
          <i className="bi bi-calendar-range text-primary fs-5"></i>
          <label className="fw-semibold mb-0">From</label>
          <input type="date" className="form-control" style={{ maxWidth: 180 }} value={from} onChange={e => setFrom(e.target.value)} />
          <label className="fw-semibold mb-0">To</label>
          <input type="date" className="form-control" style={{ maxWidth: 180 }} value={to} onChange={e => setTo(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary"></div>
        </div>
      ) : (
        <>
          {/* ── Summary cards ─────────────────────────── */}
          <div className="row g-3 mb-4">
            {[
              { label: 'Total Returned',  value: summary.total_liters.toFixed(1), unit: 'L', icon: 'bi-arrow-counterclockwise', color: '#f59e0b' },
              { label: 'Cow Returned',     value: summary.total_cow.toFixed(1),     unit: 'L', icon: 'bi-droplet-fill', color: '#ca8a04' },
              { label: 'Buffalo Returned', value: summary.total_buffalo.toFixed(1), unit: 'L', icon: 'bi-droplet-fill', color: '#7c3aed' },
              { label: 'Approved Requests', value: summary.total_requests, unit: '', icon: 'bi-check-circle-fill', color: '#15803d' },
            ].map(stat => (
              <div key={stat.label} className="col-6 col-md-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex align-items-center gap-3">
                    <div className="rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
                      style={{ width: 50, height: 50, background: stat.color }}>
                      <i className={`bi ${stat.icon} fs-5`}></i>
                    </div>
                    <div>
                      <div className="fw-bold fs-3 lh-1">
                        {stat.value}{stat.unit && <small className="fs-6 fw-normal text-muted"> {stat.unit}</small>}
                      </div>
                      <div className="text-muted small">{stat.label}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ── By employee ─────────────────────────────── */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white border-bottom py-3">
              <h6 className="mb-0 fw-semibold"><i className="bi bi-people-fill me-2 text-primary"></i>By Employee</h6>
            </div>
            {byEmployee.length === 0 ? (
              <div className="card-body text-center py-4 text-muted">
                <i className="bi bi-inbox fs-2 d-block mb-2"></i>No approved returns in this range.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                  <thead className="table-light">
                    <tr>
                      <th className="ps-4">Employee</th>
                      <th className="text-center">Requests</th>
                      <th className="text-center">🐄 Cow (L)</th>
                      <th className="text-center">🐃 Buffalo (L)</th>
                      <th className="text-center">Total (L)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byEmployee.map(e => (
                      <tr key={e.employee_id}>
                        <td className="ps-4">
                          <div className="fw-semibold">{e.employee_name}</div>
                          <div className="text-muted small">{e.employee_code}</div>
                        </td>
                        <td className="text-center">{e.count}</td>
                        <td className="text-center">{e.cow_liters.toFixed(1)}</td>
                        <td className="text-center">{e.buffalo_liters.toFixed(1)}</td>
                        <td className="text-center fw-bold">{e.total_liters.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ── Date-wise detail ─────────────────────────── */}
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom py-3">
              <h6 className="mb-0 fw-semibold"><i className="bi bi-calendar3 me-2 text-primary"></i>Date-wise Returns</h6>
            </div>
            {requests.length === 0 ? (
              <div className="card-body text-center py-4 text-muted">
                <i className="bi bi-inbox fs-2 d-block mb-2"></i>No approved returns in this range.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                  <thead className="table-light">
                    <tr>
                      <th className="ps-4">Date</th>
                      <th>Employee</th>
                      <th className="text-center">🐄 Cow (L)</th>
                      <th className="text-center">🐃 Buffalo (L)</th>
                      <th className="text-center">Total (L)</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map(r => (
                      <tr key={r.id}>
                        <td className="ps-4">{r.allocation_date}</td>
                        <td>{r.employee?.name}</td>
                        <td className="text-center">{Number(r.cow_liters).toFixed(1)}</td>
                        <td className="text-center">{Number(r.buffalo_liters).toFixed(1)}</td>
                        <td className="text-center fw-bold">{Number(r.total_liters).toFixed(1)}</td>
                        <td className="text-muted">{r.reason ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
