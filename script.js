/* =====================================================
   TikTok Shop Affiliate · BI Dashboard — script.js v2
   Data-driven: all values from data.json / uploaded JSON
   ===================================================== */
'use strict';

var DB = {};
var CHARTS = {};

/* ─────────────────────────────────────────────────────
   1. DATA LOADING
───────────────────────────────────────────────────── */
function loadData() {
  showLoading(true);
  fetch('data.json')
    .then(function(res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function(json) { applyData(json); showLoading(false); })
    .catch(function(err) {
      console.warn('Could not load data.json:', err);
      showLoading(false);
      showToast('Không tải được data.json. Hãy upload file JSON.', 'error');
    });
}

function uploadJsonFile(event) {
  var file = event.target.files[0];
  if (!file) return;
  if (!file.name.endsWith('.json')) { showToast('Vui lòng chọn file .json', 'error'); return; }
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      applyData(JSON.parse(e.target.result));
      showToast('✓ Đã tải dữ liệu từ ' + file.name, 'success');
    } catch (err) { showToast('JSON không hợp lệ: ' + err.message, 'error'); }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function applyData(json) {
  DB = json;
  renderAll();
}

/* ─────────────────────────────────────────────────────
   2. MASTER RENDER
───────────────────────────────────────────────────── */
function renderAll() {
  renderMeta();
  renderNSM();
  renderKPIs();
  renderInsights();
  renderCharts();
  renderContentTable();
  renderHeatmap();
  renderOperationalKPIs();
  renderBankReconTable();
  renderOperationalCharts();
  renderAlerts();
}

/* ─────────────────────────────────────────────────────
   3. META
───────────────────────────────────────────────────── */
function renderMeta() {
  var m = DB.meta || {};
  setText('meta-period', m.period_label || '');
  setText('meta-sub', (m.period || '') + ' · Creator Commission Management · Dữ liệu thực tế');
}

/* ─────────────────────────────────────────────────────
   4. NSM BANNER
───────────────────────────────────────────────────── */
function renderNSM() {
  var s = DB.summary || {}, m = DB.meta || {};
  setText('nsm-gmv',       fmtTr(s.gmv) + ' triệu VND');
  setText('nsm-rate',      (s.commission_rate || 0).toFixed(2) + '%');
  setText('nsm-rate-calc', fmtTr(s.commission) + 'M ÷ ' + fmtTr(s.gmv) + 'M');
  setText('nsm-desc-text', m.nsm_description || '');
  setText('nsm-label-text',m.nsm_label || 'Actual Commission Base');
}

/* ─────────────────────────────────────────────────────
   5. EXECUTIVE KPI CARDS
───────────────────────────────────────────────────── */
function renderKPIs() {
  var s = DB.summary || {};
  setText('kpi-gmv-val',  fmtTr(s.gmv));
  setText('kpi-gmv-chg',  formatChange(s.gmv_change, 'T5 vs T4'));
  setText('kpi-gmv-ctx',  s.gmv_note || '');
  setChgClass('kpi-gmv-chg-el', s.gmv_change);

  setText('kpi-comm-val', fmtTr(s.commission));
  setText('kpi-comm-chg', formatChange(s.commission_change, 'T5 vs T4'));
  setText('kpi-comm-ctx', 'Rate hiệu quả: ' + (s.commission_rate || 0).toFixed(2) + '% GMV');
  setChgClass('kpi-comm-chg-el', s.commission_change);

  setText('kpi-ord-val',  fmtNum(s.orders));
  setText('kpi-ord-chg',  formatChange(s.orders_change, 'T5 vs T4'));
  setText('kpi-ord-ctx',  s.orders_note || '');
  setChgClass('kpi-ord-chg-el', s.orders_change);

  setText('kpi-ref-val',  (s.refund_rate || 0).toFixed(2));
  setText('kpi-ref-chg',  s.refund_alert || '');
  setText('kpi-ref-ctx',  s.refund_note  || '');

  setText('kpi-cr-val',   s.active_creators || 0);
  setText('kpi-cr-ctx',   s.creators_note   || '');
}

/* ─────────────────────────────────────────────────────
   6. STRATEGIC INSIGHTS
───────────────────────────────────────────────────── */
function renderInsights() {
  var list = DB.insights || [];
  var el   = document.getElementById('insights-list');
  if (!el) return;
  var bgMap = {
    danger:  { bg: '#FEE2E2', color: '#DC2626' },
    warning: { bg: '#FEF3C7', color: '#D97706' },
    success: { bg: '#DCFCE7', color: '#16A34A' },
    info:    { bg: '#DBEAFE', color: '#1D4ED8' }
  };
  el.innerHTML = list.map(function(item) {
    var s = bgMap[item.type] || bgMap.info;
    return '<div class="insight-item">'
      + '<div class="insight-ico" style="background:' + s.bg + ';">'
      + '<i class="ti ' + item.icon + '" style="color:' + s.color + ';"></i></div>'
      + '<div><div class="insight-body">' + item.body + '</div>'
      + '<div class="insight-act" style="color:' + (item.action_color || s.color) + ';">' + item.action + '</div></div>'
      + '</div>';
  }).join('');
}

/* ─────────────────────────────────────────────────────
   7. EXECUTIVE CHARTS
───────────────────────────────────────────────────── */
function renderCharts() {
  renderTrendChart();
  renderCreatorChart();
  renderCreatorShareChart();
  renderContentChart();
  renderShopChart();
}

function renderTrendChart() {
  var trend  = DB.trend || [];
  destroyChart('trend');
  var ctx = getCtx('trendChart'); if (!ctx) return;
  CHARTS.trend = new Chart(ctx, {
    type: 'line',
    data: {
      labels: trend.map(function(d) { return d.month; }),
      datasets: [
        { label:'GMV (tr VND)',         data: trend.map(function(d){return d.gmv;}),
          borderColor:'#2563EB', backgroundColor:'rgba(37,99,235,.07)',
          fill:true, tension:.38, pointRadius:5, pointBackgroundColor:'#2563EB',
          borderWidth:2.5, yAxisID:'y' },
        { label:'Commission (tr VND)',  data: trend.map(function(d){return d.commission;}),
          borderColor:'#16A34A', backgroundColor:'rgba(22,163,74,.07)',
          fill:true, tension:.38, pointRadius:5, pointBackgroundColor:'#16A34A',
          borderWidth:2.5, borderDash:[6,3], yAxisID:'y1' }
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      interaction:{ mode:'index', intersect:false },
      plugins:{ legend:{ display:false },
        tooltip:{ callbacks:{ label:function(c){ return c.dataset.label+': '+c.raw.toFixed(1)+' tr VND'; } } } },
      scales:{
        y:  { type:'linear', position:'left',  ticks:{ callback:function(v){return v+'tr';}, font:{size:10}, color:'#9CA3AF' }, grid:{ color:'rgba(0,0,0,.04)' } },
        y1: { type:'linear', position:'right', ticks:{ callback:function(v){return v+'tr';}, font:{size:10}, color:'#16A34A' }, grid:{ drawOnChartArea:false } },
        x:  { ticks:{ font:{size:11}, color:'#6B7280' }, grid:{ display:false } }
      }
    }
  });
}

function renderCreatorChart() {
  var creators = DB.creators || [];
  var palette  = ['#1E3A8A','#3B82F6','#BFDBFE','#93C5FD','#DBEAFE'];
  destroyChart('creator');
  var ctx = getCtx('creatorChart'); if (!ctx) return;
  CHARTS.creator = new Chart(ctx, {
    type:'bar',
    data:{
      labels: creators.map(function(c){return c.name;}),
      datasets:[{ label:'Commission (tr VND)',
        data: creators.map(function(c){return c.commission;}),
        backgroundColor: creators.map(function(_,i){return palette[i]||palette[palette.length-1];}),
        borderRadius:6, barThickness:22 }]
    },
    options:{
      indexAxis:'y', responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false},
        tooltip:{ callbacks:{ label:function(c){return 'Commission: '+c.raw.toFixed(1)+' triệu VND';} } } },
      scales:{
        x:{ ticks:{ callback:function(v){return v+'tr';}, font:{size:10}, color:'#9CA3AF' }, grid:{ color:'rgba(0,0,0,.04)' } },
        y:{ ticks:{ font:{size:11}, color:'#374151' }, grid:{ display:false } }
      }
    }
  });
  renderCreatorTable();
  renderConcentrationRisk();
}

function renderCreatorTable() {
  var creators = DB.creators || [];
  var tbody = document.getElementById('creator-table-body'); if (!tbody) return;
  var badgeCls = ['b-err','b-warn',''];
  tbody.innerHTML = creators.map(function(c,i) {
    var bc = badgeCls[i]||'';
    var bStyle = bc ? '' : 'style="background:#F3F4F6;color:#6B7280;"';
    var dim = i === creators.length-1 ? 'color:#9CA3AF;' : '';
    return '<tr><td style="font-weight:500;'+dim+'">'+ c.name +'</td>'
      +'<td style="text-align:right;font-weight:600;'+dim+'">'+ c.commission.toFixed(1)+'M</td>'
      +'<td style="text-align:right;"><span class="badge '+bc+'" '+bStyle+'>'+c.share.toFixed(1)+'%</span></td></tr>';
  }).join('');
}

function renderConcentrationRisk() {
  var creators = DB.creators || [], hhi = DB.hhi_index || 0;
  var s1 = creators[0] ? creators[0].share.toFixed(1) : 0;
  var s2 = creators[1] ? creators[1].share.toFixed(1) : 0;
  var top2 = creators.slice(0,2).reduce(function(a,c){return a+c.share;},0);
  var bar = document.getElementById('conc-bar');
  if (bar) bar.innerHTML =
    '<div style="background:#DC2626;width:'+s1+'%;"></div>'
    +'<div style="background:#F97316;width:'+s2+'%;"></div>'
    +'<div style="background:#E5E7EB;flex:1;"></div>';
  setText('conc-hhi',  'HHI Index: '+hhi.toFixed(3)+' (Cực cao)');
  setText('conc-text', s1+'% + '+s2+'% = '+top2.toFixed(1)+'% · Ngưỡng an toàn HHI < 0.25');
}

function renderCreatorShareChart() {
  var creators = DB.creators || [];
  var colors   = ['#1E3A8A','#3B82F6','#D1D5DB','#93C5FD'];
  destroyChart('creatorShare');
  var ctx = getCtx('creatorShareChart'); if (!ctx) return;
  CHARTS.creatorShare = new Chart(ctx, {
    type:'doughnut',
    data:{ labels: creators.map(function(c){return c.name;}),
      datasets:[{ data: creators.map(function(c){return c.share;}),
        backgroundColor: creators.map(function(_,i){return colors[i]||'#E5E7EB';}),
        borderColor:'#fff', borderWidth:3, hoverOffset:6 }]
    },
    options:{ responsive:true, maintainAspectRatio:false, cutout:'68%',
      plugins:{ legend:{display:false},
        tooltip:{ callbacks:{ label:function(c){return c.label+': '+c.raw+'%';} } } } }
  });
}

function renderContentChart() {
  var types = DB.content_types || [];
  destroyChart('content');
  var ctx = getCtx('contentChart'); if (!ctx) return;
  CHARTS.content = new Chart(ctx, {
    type:'bar',
    data:{
      labels: types.map(function(t){return t.type;}),
      datasets:[
        { label:'GMV (tỷ VND)',
          data: types.map(function(t){return +(t.gmv/1000).toFixed(3);}),
          backgroundColor:'rgba(37,99,235,.82)', borderRadius:5, yAxisID:'y' },
        { label:'Commission (tr VND)',
          data: types.map(function(t){return t.commission;}),
          backgroundColor:'rgba(22,163,74,.82)', borderRadius:5, yAxisID:'y1' }
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false},
        tooltip:{ callbacks:{ label:function(c){
          return c.datasetIndex===0 ? 'GMV: '+c.raw.toFixed(3)+' tỷ VND' : 'Commission: '+c.raw.toFixed(1)+' tr VND';
        }}}},
      scales:{
        y:  { type:'linear', position:'left',  ticks:{ callback:function(v){return v+' tỷ';}, font:{size:10}, color:'#2563EB' }, grid:{ color:'rgba(0,0,0,.04)' } },
        y1: { type:'linear', position:'right', ticks:{ callback:function(v){return v+' tr';}, font:{size:10}, color:'#16A34A' }, grid:{ drawOnChartArea:false } },
        x:  { ticks:{ font:{size:11}, color:'#374151' }, grid:{ display:false } }
      }
    }
  });
}

function renderContentTable() {
  var types = DB.content_types || [];
  var tbody = document.getElementById('content-table-body'); if (!tbody) return;
  var nameColors = ['#2563EB','#16A34A','#6366F1','#9CA3AF'];
  tbody.innerHTML = types.map(function(t,i) {
    var dim = i===types.length-1 ? 'color:#9CA3AF;' : '';
    var rs  = t.rate>=15 ? 'b-ok' : t.rate>=10 ? null : t.rate>=8 ? 'b-info' : null;
    var badge = rs
      ? '<span class="badge '+rs+'">'
      : (t.rate>=10
        ? '<span class="badge" style="background:#F3E8FF;color:#6B21A8;">'
        : '<span class="badge" style="background:#F3F4F6;color:#6B7280;">');
    return '<tr>'
      +'<td style="font-weight:600;color:'+(nameColors[i]||'#374151')+';">'+t.type+'</td>'
      +'<td style="text-align:right;'+dim+'">'+fmtNum(t.gmv)+'M</td>'
      +'<td style="text-align:right;'+dim+'">'+t.commission.toFixed(1)+'M</td>'
      +'<td style="text-align:right;">'+badge+t.rate.toFixed(1)+'%</span></td>'
      +'<td style="text-align:right;'+dim+'">'+fmtNum(t.orders)+'</td>'
      +'</tr>';
  }).join('');
}

function renderShopChart() {
  var shops   = (DB.shops||[]).slice(0,8);
  var palette = ['#1E3A8A','#2563EB','#3B82F6','#3B82F6','#60A5FA','#60A5FA','#93C5FD','#93C5FD'];
  destroyChart('shop');
  var ctx = getCtx('shopChart'); if (!ctx) return;
  CHARTS.shop = new Chart(ctx, {
    type:'bar',
    data:{
      labels: shops.map(function(s){return s.name;}),
      datasets:[{ label:'Commission (tr VND)', data:shops.map(function(s){return s.commission;}),
        backgroundColor: shops.map(function(_,i){return palette[i]||'#DBEAFE';}),
        borderRadius:5, barThickness:16 }]
    },
    options:{
      indexAxis:'y', responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false},
        tooltip:{ callbacks:{ label:function(c){return 'Commission: '+c.raw.toFixed(1)+' triệu VND';} } } },
      scales:{
        x:{ ticks:{ callback:function(v){return v+' tr';}, font:{size:10}, color:'#9CA3AF' }, grid:{ color:'rgba(0,0,0,.04)' } },
        y:{ ticks:{ font:{size:10}, color:'#374151' }, grid:{ display:false } }
      }
    }
  });
}

/* ─────────────────────────────────────────────────────
   8. HEATMAP
───────────────────────────────────────────────────── */
function renderHeatmap() {
  var risk = DB.risk_monitoring || [];
  var el   = document.getElementById('heatmapContainer');
  if (!el || !risk.length) return;

  function rateColor(r) {
    return r < 0.15 ? {bg:'#D1FAE5',color:'#065F46'}
         : r < 0.30 ? {bg:'#FEF3C7',color:'#92400E'}
         :             {bg:'#FEE2E2',color:'#991B1B'};
  }
  var maxOrd = Math.max.apply(null, risk.map(function(r){return r.orders;}));
  var maxGmv = Math.max.apply(null, risk.map(function(r){return r.gmv;}));

  var h = '<div>';
  // header
  h += '<div style="display:flex;gap:4px;margin-bottom:6px;">'
     + '<div style="width:72px;"></div>';
  risk.forEach(function(r){ h += '<div style="flex:1;text-align:center;font-size:11px;font-weight:600;color:#6B7280;">'+r.month+'</div>'; });
  h += '</div>';
  // refund row
  h += '<div class="hm-row"><div class="hm-label">Refund %</div>';
  risk.forEach(function(r){ var c=rateColor(r.refund_rate); h+='<div class="hm-cell" style="background:'+c.bg+';color:'+c.color+';">'+r.refund_rate.toFixed(2)+'%</div>'; });
  h += '</div>';
  // orders row
  h += '<div class="hm-row"><div class="hm-label">Đơn</div>';
  risk.forEach(function(r){ var i=(r.orders/maxOrd)*.45+.08; h+='<div class="hm-cell" style="background:rgba(50,102,173,'+i.toFixed(2)+');color:#1E3A8A;">'+(r.orders>=1000?(r.orders/1000).toFixed(1)+'k':r.orders)+'</div>'; });
  h += '</div>';
  // gmv row
  h += '<div class="hm-row"><div class="hm-label">GMV (tr)</div>';
  risk.forEach(function(r){ var i=(r.gmv/maxGmv)*.45+.06; h+='<div class="hm-cell" style="background:rgba(37,99,235,'+i.toFixed(2)+');color:#1E3A8A;">'+r.gmv.toFixed(0)+'</div>'; });
  h += '</div>';
  // legend
  h += '<div style="display:flex;gap:14px;margin-top:10px;font-size:10px;color:#6B7280;">'
     + '<span style="display:flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:2px;background:#D1FAE5;display:inline-block;"></span>Normal</span>'
     + '<span style="display:flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:2px;background:#FEF3C7;display:inline-block;"></span>Watch</span>'
     + '<span style="display:flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:2px;background:#FEE2E2;display:inline-block;"></span>Alert</span>'
     + '</div></div>';
  el.innerHTML = h;
}

/* ─────────────────────────────────────────────────────
   9. OPERATIONAL KPIs  (4 cards: Bank | Recon | AFF Comm | Total Creator)
───────────────────────────────────────────────────── */
function renderOperationalKPIs() {
  var o = DB.operational_summary || {};

  /* Card 1 — Total Bank Received */
  setText('op-bank-val', fmtTr(o.total_bank));
  setText('op-bank-ctx', o.bank_period || '');

  /* Card 2 — Reconciliation Accuracy */
  setText('op-recon-val', (o.recon_accuracy || 100));

  /* Card 3 — Total AFF Commission */
  setText('op-aff-comm-val', fmtTr(o.aff_commission_total));
  setText('op-aff-comm-chg', 'AFF6 T6: +' + (o.aff_t6_growth || 0) + '% vs AFF5');
  setText('op-aff-comm-ctx', 'AFF6 = ' + (o.aff6_share || 0) + '% tổng AFF commission');

  /* Card 4 — Total Creator */
  var cur  = o.total_creators  || (DB.creators ? DB.creators.length : 0);
  var prev = o.total_creators_prev || cur;
  var diff = cur - prev;
  setText('op-cr-val', cur);
  setText('op-cr-ctx', o.creators_subtext || '');

  var chgEl = document.getElementById('op-cr-chg-el');
  var chgTxt = document.getElementById('op-cr-chg');
  if (chgEl && chgTxt) {
    if (diff === 0) {
      chgEl.className = 'kpi-chg neu';
      chgTxt.textContent = 'Không thay đổi vs kỳ trước';
    } else {
      chgEl.className = 'kpi-chg ' + (diff > 0 ? 'up' : 'down');
      chgTxt.textContent = (diff > 0 ? '+' : '') + diff + ' creator vs kỳ trước';
    }
  }
}

/* ─────────────────────────────────────────────────────
   10. BANK RECONCILIATION TABLE
───────────────────────────────────────────────────── */
function renderBankReconTable() {
  var rows  = DB.bank_reconciliation || [];
  var tbody = document.getElementById('reconTableBody'); if (!tbody) return;
  var tBank=0, tIC=0, tAFF=0;

  tbody.innerHTML = rows.map(function(row) {
    var total = row.ic + row.aff, diff = row.bank - total, ok = Math.abs(diff) < 10;
    tBank += row.bank; tIC += row.ic; tAFF += row.aff;
    var partial = row.period.includes('partial') || row.period.includes('⚠');
    return '<tr'+(partial?' style="color:#D97706;"':'')+'>'
      +'<td>'+row.period+'</td><td>'+fmtVND(row.bank)+'</td>'
      +'<td>'+fmtVND(row.ic)+'</td><td>'+fmtVND(row.aff)+'</td>'
      +'<td>'+fmtVND(total)+'</td>'
      +'<td style="font-weight:600;color:'+(ok?'#059669':'#DC2626')+';">'+(diff===0?'0':fmtVND(diff))+'</td>'
      +'<td style="text-align:center;"><span class="badge '+(ok?'b-ok':'b-err')+'">'+(ok?'✓ KHỚP':'✗ LỆCH')+'</span></td>'
      +'</tr>';
  }).join('');

  var tAll = tIC + tAFF;
  setText('recon-foot-bank',  fmtVND(tBank));
  setText('recon-foot-ic',    fmtVND(tIC));
  setText('recon-foot-aff',   fmtVND(tAFF));
  setText('recon-foot-total', fmtVND(tAll));
  setText('recon-foot-diff',  fmtVND(tBank - tAll));
}

/* ─────────────────────────────────────────────────────
   11. OPERATIONAL CHARTS
───────────────────────────────────────────────────── */
function renderOperationalCharts() {
  renderPayoutChart();
  renderAFFChart();
  renderTreemap();
  renderCreatorPayoutTable();
}

function renderPayoutChart() {
  var data = DB.payout_trend || [];
  destroyChart('payout');
  var ctx = getCtx('payoutChart'); if (!ctx) return;
  CHARTS.payout = new Chart(ctx, {
    type:'line',
    data:{
      labels: data.map(function(d){return d.period;}),
      datasets:[
        { label:'Bank received', data:data.map(function(d){return d.bank;}),
          borderColor:'#2563EB', backgroundColor:'rgba(37,99,235,.06)',
          fill:true, tension:.28, pointRadius:6, borderWidth:2.5 },
        { label:'TikTok payout', data:data.map(function(d){return d.tiktok;}),
          borderColor:'#6B7280', borderDash:[7,4], tension:.28,
          pointRadius:4, pointStyle:'triangle', borderWidth:2 }
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      interaction:{ mode:'index', intersect:false },
      plugins:{ legend:{display:false},
        tooltip:{ callbacks:{ label:function(c){return c.dataset.label+': '+c.raw.toFixed(1)+' triệu VND';} } } },
      scales:{
        y:{ ticks:{ callback:function(v){return v+' tr';}, font:{size:10}, color:'#9CA3AF' }, grid:{ color:'rgba(0,0,0,.04)' } },
        x:{ ticks:{ font:{size:10}, color:'#6B7280', maxRotation:0 }, grid:{ display:false } }
      }
    }
  });
}

function renderAFFChart() {
  var campaigns = DB.aff_campaigns || [];
  var values    = campaigns.map(function(c){return c.commission;});
  var maxVal    = Math.max.apply(null, values);
  destroyChart('aff');
  var ctx = getCtx('affChart'); if (!ctx) return;
  CHARTS.aff = new Chart(ctx, {
    type:'bar',
    data:{
      labels: campaigns.map(function(c){return c.id;}),
      datasets:[{ label:'AFF Commission (tr VND)', data:values,
        backgroundColor: campaigns.map(function(c){
          return c.commission===maxVal?'#1E3A8A': c.commission>1?'#3B82F6':'#DBEAFE';
        }), borderRadius:6 }]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false},
        tooltip:{ callbacks:{ label:function(c){return 'Commission: '+c.raw.toFixed(3)+' triệu VND';} } } },
      scales:{
        y:{ ticks:{ callback:function(v){return v+' tr';}, font:{size:10}, color:'#9CA3AF' }, grid:{ color:'rgba(0,0,0,.04)' } },
        x:{ ticks:{ font:{size:11}, color:'#374151' }, grid:{ display:false } }
      }
    }
  });
}

function renderTreemap() {
  var creators = DB.creators || [];
  var palette  = ['#1E3A8A','#3B82F6','#E5E7EB'];
  var el = document.getElementById('treemapContainer'); if (!el) return;
  var h = '<div class="treemap-wrap">';
  creators.forEach(function(c,i) {
    var small = i===creators.length-1 && c.share<1;
    var bg    = palette[i]||'#E5E7EB';
    var flex  = Math.max(c.share,.5);
    h += '<div class="tmap-blk" style="flex:'+flex+';background:'+bg+';'+(small?'min-width:30px;':'')+';">';
    if (small) {
      h += '<div style="font-size:9px;color:#6B7280;writing-mode:vertical-rl;transform:rotate(180deg);">other</div>';
    } else {
      h += '<div class="tmap-name" style="color:#fff;">'+c.name+'</div>'
         + '<div class="tmap-share" style="color:#fff;">'+c.share.toFixed(1)+'%</div>'
         + '<div class="tmap-val" style="color:rgba(255,255,255,.8);">'+c.commission.toFixed(1)+'M VND</div>';
    }
    h += '</div>';
  });
  h += '</div>';
  el.innerHTML = h;
}

function renderCreatorPayoutTable() {
  var creators = DB.creators || [];
  var tbody    = document.getElementById('creator-payout-body'); if (!tbody) return;
  var badges   = ['b-err','b-info',''];
  var nameColors = ['#1E3A8A','#3B82F6','#9CA3AF'];
  tbody.innerHTML = creators.map(function(c,i){
    var bc = badges[i]||''; var bStyle = bc?'':'style="background:#F3F4F6;color:#6B7280;"';
    var dim = i===creators.length-1 ? 'color:#9CA3AF;':'';
    return '<tr>'
      +'<td style="font-weight:600;color:'+(nameColors[i]||'#374151')+';">'+c.name+'</td>'
      +'<td style="text-align:right;font-weight:600;'+dim+'">'+c.commission.toFixed(1)+'M VND</td>'
      +'<td style="text-align:right;"><span class="badge '+bc+'" '+bStyle+'>'+c.share.toFixed(1)+'%</span></td>'
      +'<td style="text-align:right;'+dim+'">'+fmtNum(c.orders)+'</td>'
      +'</tr>';
  }).join('');
}

/* ─────────────────────────────────────────────────────
   12. OPERATIONAL ALERTS
───────────────────────────────────────────────────── */
function renderAlerts() {
  var alerts = DB.operational_alerts || [];
  var el     = document.getElementById('alerts-container'); if (!el) return;
  var map = {
    red:    { cls:'ac-red',    tc:'#991B1B', bc:'#7F1D1D', ac:'#DC2626' },
    orange: { cls:'ac-orange', tc:'#92400E', bc:'#78350F', ac:'#D97706' },
    green:  { cls:'ac-green',  tc:'#065F46', bc:'#064E3B', ac:'#059669' }
  };
  el.innerHTML = alerts.map(function(a) {
    var t = map[a.type]||map.orange;
    return '<div class="alert-card '+t.cls+'">'
      +'<div class="ac-title" style="color:'+t.tc+';"><i class="ti '+a.icon+'"></i>'+a.title+'</div>'
      +'<div class="ac-body" style="color:'+t.bc+';">'+a.body+'</div>'
      +'<div class="ac-action" style="color:'+t.ac+';">'+a.action+'</div>'
      +'</div>';
  }).join('');
}

/* ─────────────────────────────────────────────────────
   13. TAB SWITCHING
───────────────────────────────────────────────────── */
function switchTab(name, btn) {
  ['executive','operational'].forEach(function(t) {
    var el = document.getElementById('tab-'+t);
    if (el) el.style.display = (t===name)?'block':'none';
  });
  document.querySelectorAll('.db-tab').forEach(function(b) {
    b.classList.remove('active'); b.setAttribute('aria-selected','false');
  });
  if (btn) { btn.classList.add('active'); btn.setAttribute('aria-selected','true'); }
  setTimeout(function(){ Object.values(CHARTS).forEach(function(c){ if(c&&c.resize)c.resize(); }); }, 60);
}

/* ─────────────────────────────────────────────────────
   14. UTILITIES
───────────────────────────────────────────────────── */
function getCtx(id) { var el=document.getElementById(id); return el?el.getContext('2d'):null; }
function destroyChart(k) { if(CHARTS[k]){try{CHARTS[k].destroy();}catch(e){}CHARTS[k]=null;} }
function setText(id, v) { var el=document.getElementById(id); if(el) el.textContent=v; }
function setChgClass(id, change) {
  var el=document.getElementById(id); if(!el) return;
  el.className='kpi-chg';
  el.classList.add(change==null?'neu':change>0?'up':'down');
}
function fmtVND(n) { return (n||0).toLocaleString('vi-VN'); }
function fmtNum(n) { return (n||0).toLocaleString('vi-VN'); }
function fmtTr(n)  { if(n==null) return '0'; return Number(n).toLocaleString('vi-VN',{maximumFractionDigits:1}); }
function formatChange(val, suffix) {
  if(val==null) return '';
  return (val>0?'+':'')+val.toFixed(1)+'% '+(suffix||'');
}
function showLoading(show) {
  var el=document.getElementById('loading-overlay'); if(!el) return;
  show ? el.classList.remove('hidden') : el.classList.add('hidden');
}
function showToast(msg, type) {
  var el=document.getElementById('toast'); if(!el) return;
  el.textContent=msg; el.className='toast '+(type||'success'); el.classList.add('show');
  setTimeout(function(){ el.classList.remove('show'); }, 3500);
}

/* ─────────────────────────────────────────────────────
   15. BOOTSTRAP
───────────────────────────────────────────────────── */
(function init() {
  ['executive','operational'].forEach(function(t) {
    var el=document.getElementById('tab-'+t);
    if(el) el.style.display=(t==='executive')?'block':'none';
  });
  var fi=document.getElementById('jsonFileInput');
  if(fi) fi.addEventListener('change', uploadJsonFile);
  setTimeout(loadData, 150);
})();
