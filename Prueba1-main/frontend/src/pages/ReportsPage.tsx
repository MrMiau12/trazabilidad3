import { useEffect, useState, useRef } from 'react';
import { getFarms } from '../services/farm.api';
import { getAnimals } from '../services/animal.api';
import {
  getInventoryReportApi,
  getVaccinationReportApi,
  getTraceabilityReportApi,
  getWeightCurveApi,
} from '../services/auth.api';

type ReportType = 'inventory' | 'vaccination' | 'traceability' | 'weight-curve';

interface Farm { id: number; name: string; location: string; }
interface Animal { id: number; uniqueId: string; race: string; status: string; farm?: { id: number; name: string }; }

const reportOptions: { value: ReportType; icon: string; label: string; entity: 'farm' | 'animal' }[] = [
  { value: 'inventory', icon: '📋', label: 'Inventario de Finca', entity: 'farm' },
  { value: 'vaccination', icon: '💉', label: 'Certificado de Vacunación', entity: 'animal' },
  { value: 'traceability', icon: '🔗', label: 'Trazabilidad Completa', entity: 'animal' },
  { value: 'weight-curve', icon: '📈', label: 'Curva de Crecimiento', entity: 'animal' },
];

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('inventory');
  const [farms, setFarms] = useState<Farm[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [selectedId, setSelectedId] = useState<number | ''>('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    getFarms().then((f: any) => setFarms(f)).catch(() => {});
    getAnimals().then((a: any) => setAnimals(a)).catch(() => {});
  }, []);

  const selectedOption = reportOptions.find(r => r.value === reportType)!;
  const entityList = selectedOption.entity === 'farm' ? farms : animals;

  const handleGenerate = async () => {
    if (!selectedId) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      let data;
      switch (reportType) {
        case 'inventory': data = await getInventoryReportApi(selectedId as number); break;
        case 'vaccination': data = await getVaccinationReportApi(selectedId as number); break;
        case 'traceability': data = await getTraceabilityReportApi(selectedId as number); break;
        case 'weight-curve': data = await getWeightCurveApi(selectedId as number); break;
      }
      setReport(data);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Error al generar el reporte');
    } finally {
      setLoading(false);
    }
  };

  // Draw weight curve on canvas
  useEffect(() => {
    if (reportType !== 'weight-curve' || !report?.dataPoints || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const points = report.dataPoints as { ageDays: number; weight: number }[];
    if (points.length < 2) return;

    const W = canvas.width;
    const H = canvas.height;
    const pad = { top: 30, right: 30, bottom: 50, left: 60 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const maxDays = Math.max(...points.map(p => p.ageDays), 1);
    const maxWeight = Math.max(...points.map(p => p.weight)) * 1.15;
    const minWeight = 0;

    const toX = (d: number) => pad.left + (d / maxDays) * plotW;
    const toY = (w: number) => pad.top + plotH - ((w - minWeight) / (maxWeight - minWeight)) * plotH;

    // Clear
    ctx.fillStyle = '#1c1f2e';
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#2a2d3e';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.top + (plotH / 5) * i;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
      const wLabel = Math.round(maxWeight - (maxWeight / 5) * i);
      ctx.fillStyle = '#8b8fa3'; ctx.font = '12px Inter'; ctx.textAlign = 'right';
      ctx.fillText(`${wLabel} kg`, pad.left - 8, y + 4);
    }

    // X-axis labels
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const d = Math.round((maxDays / 4) * i);
      ctx.fillText(`${d} días`, toX(d), H - pad.bottom + 24);
    }

    // Area fill
    ctx.beginPath();
    ctx.moveTo(toX(points[0].ageDays), toY(0));
    points.forEach(p => ctx.lineTo(toX(p.ageDays), toY(p.weight)));
    ctx.lineTo(toX(points[points.length - 1].ageDays), toY(0));
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
    gradient.addColorStop(0, 'rgba(79, 110, 247, 0.25)');
    gradient.addColorStop(1, 'rgba(79, 110, 247, 0.02)');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.strokeStyle = '#4f6ef7';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(toX(p.ageDays), toY(p.weight));
      else ctx.lineTo(toX(p.ageDays), toY(p.weight));
    });
    ctx.stroke();

    // Data points
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(toX(p.ageDays), toY(p.weight), 5, 0, Math.PI * 2);
      ctx.fillStyle = '#4f6ef7';
      ctx.fill();
      ctx.strokeStyle = '#0f1117';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Title
    ctx.fillStyle = '#e8eaf0';
    ctx.font = 'bold 14px Inter';
    ctx.textAlign = 'left';
    ctx.fillText(`Curva de Crecimiento — ${report.animal?.uniqueId ?? ''}`, pad.left, 20);

  }, [report, reportType]);

  const handlePrint = () => {
    window.print();
  };

  const typeLabels: Record<string, string> = {
    WEIGHT: '⚖️ Pesaje', VACCINE: '💉 Vacuna', TREATMENT: '🩺 Tratamiento',
    MOVEMENT: '📦 Traslado', REPRODUCTION: '🐮 Reproducción', DEATH: '💀 Muerte', SALE: '💰 Venta',
  };

  return (
    <div>
      <div className="page-header">
        <h1>Reportes</h1>
      </div>

      {/* Report Selector */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="form-row">
          <div className="form-group">
            <label>Tipo de Reporte</label>
            <select
              className="form-control"
              value={reportType}
              onChange={(e) => { setReportType(e.target.value as ReportType); setReport(null); setSelectedId(''); }}
            >
              {reportOptions.map(r => (
                <option key={r.value} value={r.value}>{r.icon} {r.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>
              {selectedOption.entity === 'farm' ? 'Seleccionar Finca' : 'Seleccionar Animal'}
            </label>
            <select
              className="form-control"
              value={selectedId}
              onChange={(e) => setSelectedId(Number(e.target.value))}
            >
              <option value="">Seleccionar...</option>
              {selectedOption.entity === 'farm'
                ? farms.map(f => <option key={f.id} value={f.id}>{f.name} — {f.location}</option>)
                : animals.map(a => <option key={a.id} value={a.id}>{a.uniqueId} — {a.race} ({a.farm?.name})</option>)
              }
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading || !selectedId}>
            {loading ? 'Generando...' : '📊 Generar Reporte'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* ── Inventory Report ────────────────────────────── */}
      {report && reportType === 'inventory' && (
        <div className="card report-printable">
          <div className="card-header">
            <div>
              <h2>📋 Reporte de Inventario</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '4px 0 0' }}>
                Finca: {report.farm?.name} — {report.farm?.location} | Propietario: {report.farm?.owner}
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handlePrint}>🖨️ Imprimir / PDF</button>
          </div>

          <div className="stats-grid" style={{ marginBottom: 20 }}>
            <div className="stat-card"><div className="stat-info"><h4>Total Activos</h4><div className="stat-value">{report.summary?.totalActive}</div></div></div>
            <div className="stat-card"><div className="stat-info"><h4>Machos</h4><div className="stat-value">{report.summary?.males}</div></div></div>
            <div className="stat-card"><div className="stat-info"><h4>Hembras</h4><div className="stat-value">{report.summary?.females}</div></div></div>
            <div className="stat-card"><div className="stat-info"><h4>Peso Prom. Nac.</h4><div className="stat-value">{report.summary?.averageBirthWeight} kg</div></div></div>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Arete</th><th>Raza</th><th>Sexo</th><th>Edad (meses)</th>
                  <th>Peso Nac.</th><th>Peso Actual</th><th>Propósito</th><th>Eventos</th>
                </tr>
              </thead>
              <tbody>
                {report.animals?.map((a: any) => (
                  <tr key={a.uniqueId}>
                    <td><strong>{a.uniqueId}</strong></td>
                    <td>{a.race}</td>
                    <td>{a.gender === 'MALE' ? '♂' : '♀'}</td>
                    <td>{a.ageMonths}</td>
                    <td>{a.birthWeight} kg</td>
                    <td>{a.currentWeight ? `${a.currentWeight} kg` : '—'}</td>
                    <td>{a.purpose}</td>
                    <td>{a.totalEvents}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 12 }}>
            Generado: {new Date(report.generatedAt).toLocaleString('es-EC')}
          </p>
        </div>
      )}

      {/* ── Vaccination Report ──────────────────────────── */}
      {report && reportType === 'vaccination' && (
        <div className="card report-printable">
          <div className="card-header">
            <div>
              <h2>💉 Certificado de Vacunación</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '4px 0 0' }}>
                Animal: {report.animal?.uniqueId} — {report.animal?.race} | Finca: {report.animal?.farm}
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handlePrint}>🖨️ Imprimir / PDF</button>
          </div>

          <div className="info-grid" style={{ marginBottom: 20 }}>
            <div className="info-item"><div className="info-label">Arete</div><div className="info-value">{report.animal?.uniqueId}</div></div>
            <div className="info-item"><div className="info-label">Raza</div><div className="info-value">{report.animal?.race}</div></div>
            <div className="info-item"><div className="info-label">Sexo</div><div className="info-value">{report.animal?.gender}</div></div>
            <div className="info-item"><div className="info-label">Total Vacunas</div><div className="info-value">{report.totalVaccines}</div></div>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr><th>Fecha</th><th>Vacuna</th><th>Dosis</th><th>Registrado por</th><th>Notas</th></tr>
              </thead>
              <tbody>
                {report.vaccines?.map((v: any, i: number) => (
                  <tr key={i}>
                    <td>{v.date}</td>
                    <td><strong>{v.vaccineName}</strong></td>
                    <td>{v.dosage || '—'}</td>
                    <td>{v.registeredBy}</td>
                    <td>{v.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 12 }}>
            Generado: {new Date(report.generatedAt).toLocaleString('es-EC')}
          </p>
        </div>
      )}

      {/* ── Traceability Report ─────────────────────────── */}
      {report && reportType === 'traceability' && (
        <div className="card report-printable">
          <div className="card-header">
            <div>
              <h2>🔗 Reporte de Trazabilidad</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '4px 0 0' }}>
                Animal: {report.animal?.uniqueId} — {report.animal?.race} | Estado: {report.animal?.status}
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handlePrint}>🖨️ Imprimir / PDF</button>
          </div>

          <div className="info-grid" style={{ marginBottom: 20 }}>
            <div className="info-item"><div className="info-label">Arete</div><div className="info-value">{report.animal?.uniqueId}</div></div>
            <div className="info-item"><div className="info-label">Finca Actual</div><div className="info-value">{report.animal?.currentFarm}</div></div>
            <div className="info-item"><div className="info-label">Edad</div><div className="info-value">{report.animal?.ageMonths} meses</div></div>
            <div className="info-item"><div className="info-label">Madre</div><div className="info-value">{report.animal?.mother || 'N/A'}</div></div>
            <div className="info-item"><div className="info-label">Propósito</div><div className="info-value">{report.animal?.purpose}</div></div>
            <div className="info-item"><div className="info-label">Total Eventos</div><div className="info-value">{report.totalEvents}</div></div>
          </div>

          {report.animal?.children?.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h3 style={{ marginBottom: 12 }}>Crías</h3>
              <div className="table-container">
                <table>
                  <thead><tr><th>Arete</th><th>Raza</th><th>Sexo</th><th>Fecha Nac.</th></tr></thead>
                  <tbody>
                    {report.animal.children.map((c: any) => (
                      <tr key={c.uniqueId}>
                        <td><strong>{c.uniqueId}</strong></td>
                        <td>{c.race}</td>
                        <td>{c.gender === 'MALE' ? '♂' : '♀'}</td>
                        <td>{c.birthDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <h3 style={{ marginBottom: 12 }}>Línea de Tiempo</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Registrado por</th></tr>
              </thead>
              <tbody>
                {report.timeline?.map((ev: any, i: number) => (
                  <tr key={i}>
                    <td>{ev.date}</td>
                    <td>{typeLabels[ev.type] ?? ev.type}</td>
                    <td>
                      {ev.weight && `${ev.weight} kg`}
                      {ev.vaccineName && `${ev.vaccineName}${ev.dosage ? ` — ${ev.dosage}` : ''}`}
                      {ev.treatment && ev.treatment}
                      {ev.destinationFarm && `→ ${ev.destinationFarm}`}
                      {ev.description && !ev.weight && !ev.vaccineName && !ev.treatment && ev.description}
                    </td>
                    <td>{ev.registeredBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 12 }}>
            Generado: {new Date(report.generatedAt).toLocaleString('es-EC')}
          </p>
        </div>
      )}

      {/* ── Weight Curve ────────────────────────────────── */}
      {report && reportType === 'weight-curve' && (
        <div className="card report-printable">
          <div className="card-header">
            <div>
              <h2>📈 Curva de Crecimiento</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '4px 0 0' }}>
                Animal: {report.animal?.uniqueId} — {report.animal?.race}
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handlePrint}>🖨️ Imprimir / PDF</button>
          </div>

          <div className="info-grid" style={{ marginBottom: 20 }}>
            <div className="info-item"><div className="info-label">GDP Promedio</div><div className="info-value">{report.averageDailyGain ?? '—'} kg/día</div></div>
            <div className="info-item"><div className="info-label">Puntos de Dato</div><div className="info-value">{report.totalDataPoints}</div></div>
            <div className="info-item"><div className="info-label">Rango Destete 205d</div><div className="info-value">{report.referenceRanges?.weaning205?.min}–{report.referenceRanges?.weaning205?.max} kg</div></div>
            <div className="info-item"><div className="info-label">Rango Peso al Año</div><div className="info-value">{report.referenceRanges?.yearWeight?.min}–{report.referenceRanges?.yearWeight?.max} kg</div></div>
          </div>

          <div style={{ background: '#1c1f2e', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 16 }}>
            <canvas ref={canvasRef} width={700} height={350} style={{ width: '100%', maxWidth: 700, display: 'block', margin: '0 auto' }} />
          </div>

          <div className="table-container">
            <table>
              <thead><tr><th>Fecha</th><th>Edad (días)</th><th>Peso (kg)</th></tr></thead>
              <tbody>
                {report.dataPoints?.map((p: any, i: number) => (
                  <tr key={i}>
                    <td>{p.date}</td>
                    <td>{p.ageDays}</td>
                    <td><strong>{p.weight} kg</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 12 }}>
            Generado: {new Date(report.generatedAt).toLocaleString('es-EC')}
          </p>
        </div>
      )}
    </div>
  );
}
