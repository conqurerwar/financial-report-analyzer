export function roundTo(num, decimals = 2) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return null;
  const factor = 10 ** decimals;
  return Math.round(Number(num) * factor) / factor;
}

/**
 * Convert raw INR amount to Indian Crores (1 Crore = 10,000,000 = 1e7)
 */
export function toCrores(rawAmount) {
  if (rawAmount === null || rawAmount === undefined || Number.isNaN(Number(rawAmount))) {
    return null;
  }
  return roundTo(Number(rawAmount) / 1e7, 2);
}

export function pctChange(current, previous) {
  if (
    current === null ||
    current === undefined ||
    previous === null ||
    previous === undefined ||
    previous === 0
  ) {
    return null;
  }
  return roundTo(((current - previous) / Math.abs(previous)) * 100, 2);
}

export function computeCAGR(startVal, endVal, years) {
  if (!startVal || !endVal || startVal <= 0 || endVal <= 0 || !years || years <= 0) {
    return null;
  }
  return roundTo(((endVal / startVal) ** (1 / years) - 1) * 100, 2);
}

export function computeFinancialRatios(snapshot) {
  const annual = Array.isArray(snapshot.annualFinancials) ? snapshot.annualFinancials : [];
  const latest = annual[0] || {};
  const prev = annual[1] || {};
  const oldest = annual.length >= 3 ? annual[annual.length - 1] : null;
  const yearsSpan = annual.length >= 3 ? annual.length - 1 : 0;

  const revenueCr = latest.revenueCr ?? snapshot.metrics?.revenueCr ?? null;
  const ebitdaCr = latest.ebitdaCr ?? snapshot.metrics?.ebitdaCr ?? null;
  const ebitCr = latest.ebitCr ?? null;
  const patCr = latest.patCr ?? snapshot.metrics?.patCr ?? null;
  const totalDebtCr = latest.totalDebtCr ?? snapshot.metrics?.totalDebtCr ?? null;
  const cashCr = latest.cashCr ?? snapshot.metrics?.cashCr ?? null;
  const equityCr = latest.equityCr ?? null;
  const totalAssetsCr = latest.totalAssetsCr ?? null;
  const currentLiabilitiesCr = latest.currentLiabilitiesCr ?? null;
  const interestExpenseCr = latest.interestExpenseCr ?? null;
  const cfoCr = latest.cfoCr ?? snapshot.metrics?.cfoCr ?? null;
  const capexCr = latest.capexCr ?? null;

  const revenueGrowthYoY = pctChange(revenueCr, prev.revenueCr);
  const patGrowthYoY = pctChange(patCr, prev.patCr);
  const revenueCagr = oldest ? computeCAGR(oldest.revenueCr, revenueCr, yearsSpan) : null;
  const patCagr = oldest ? computeCAGR(oldest.patCr, patCr, yearsSpan) : null;

  const operatingMarginPct =
    snapshot.metrics?.operatingMarginPct ??
    (ebitCr !== null && revenueCr ? roundTo((ebitCr / revenueCr) * 100, 2) : null);

  const ebitdaMarginPct =
    ebitdaCr !== null && revenueCr ? roundTo((ebitdaCr / revenueCr) * 100, 2) : null;

  const netProfitMarginPct =
    snapshot.metrics?.netProfitMarginPct ??
    (patCr !== null && revenueCr ? roundTo((patCr / revenueCr) * 100, 2) : null);

  const roePct =
    snapshot.metrics?.roePct ??
    (patCr !== null && equityCr && equityCr > 0 ? roundTo((patCr / equityCr) * 100, 2) : null);

  // ROCE = EBIT / (Total Assets - Current Liabilities)
  const capitalEmployedCr =
    totalAssetsCr !== null && currentLiabilitiesCr !== null
      ? totalAssetsCr - currentLiabilitiesCr
      : equityCr !== null && totalDebtCr !== null
      ? equityCr + totalDebtCr
      : null;

  const rocePct =
    ebitCr !== null && capitalEmployedCr && capitalEmployedCr > 0
      ? roundTo((ebitCr / capitalEmployedCr) * 100, 2)
      : null;

  const debtToEquity =
    snapshot.metrics?.debtToEquity ??
    (totalDebtCr !== null && equityCr && equityCr > 0
      ? roundTo(totalDebtCr / equityCr, 2)
      : null);

  const interestCoverage =
    ebitCr !== null && interestExpenseCr && Math.abs(interestExpenseCr) > 0
      ? roundTo(ebitCr / Math.abs(interestExpenseCr), 2)
      : null;

  const fcfCr =
    snapshot.metrics?.freeCashFlowCr ??
    (cfoCr !== null && capexCr !== null ? roundTo(cfoCr - Math.abs(capexCr), 2) : null);

  const cfoToPatRatio =
    cfoCr !== null && patCr && patCr > 0 ? roundTo(cfoCr / patCr, 2) : null;

  const netDebtCr =
    totalDebtCr !== null && cashCr !== null ? roundTo(totalDebtCr - cashCr, 2) : null;

  const pe = snapshot.metrics?.peRatio ?? null;
  const pegRatio =
    pe && patCagr && patCagr > 0 ? roundTo(pe / patCagr, 2) : null;

  return {
    revenueCr,
    ebitdaCr,
    patCr,
    totalDebtCr,
    cashCr,
    netDebtCr,
    cfoCr,
    fcfCr,
    revenueGrowthYoY,
    patGrowthYoY,
    revenueCagr,
    patCagr,
    cagrYears: yearsSpan || null,
    operatingMarginPct,
    ebitdaMarginPct,
    netProfitMarginPct,
    roePct,
    rocePct,
    debtToEquity,
    interestCoverage,
    cfoToPatRatio,
    pegRatio,
  };
}
