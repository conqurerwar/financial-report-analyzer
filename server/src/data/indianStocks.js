export const INDIAN_STOCKS = [
  // IT & Tech
  { symbol: 'TCS.NS', short: 'TCS', name: 'Tata Consultancy Services Ltd', sector: 'IT Services', peers: ['INFY.NS', 'WIPRO.NS', 'HCLTECH.NS', 'TECHM.NS'] },
  { symbol: 'INFY.NS', short: 'INFY', name: 'Infosys Ltd', sector: 'IT Services', peers: ['TCS.NS', 'WIPRO.NS', 'HCLTECH.NS', 'LTIM.NS'] },
  { symbol: 'HCLTECH.NS', short: 'HCLTECH', name: 'HCL Technologies Ltd', sector: 'IT Services', peers: ['TCS.NS', 'INFY.NS', 'WIPRO.NS', 'TECHM.NS'] },
  { symbol: 'WIPRO.NS', short: 'WIPRO', name: 'Wipro Ltd', sector: 'IT Services', peers: ['TCS.NS', 'INFY.NS', 'HCLTECH.NS', 'TECHM.NS'] },
  { symbol: 'TECHM.NS', short: 'TECHM', name: 'Tech Mahindra Ltd', sector: 'IT Services', peers: ['TCS.NS', 'INFY.NS', 'HCLTECH.NS', 'WIPRO.NS'] },
  { symbol: 'LTIM.NS', short: 'LTIM', name: 'LTIMindtree Ltd', sector: 'IT Services', peers: ['INFY.NS', 'HCLTECH.NS', 'PERSISTENT.NS', 'COFORGE.NS'] },
  { symbol: 'PERSISTENT.NS', short: 'PERSISTENT', name: 'Persistent Systems Ltd', sector: 'IT Services', peers: ['COFORGE.NS', 'LTIM.NS', 'MPHASIS.NS'] },
  { symbol: 'COFORGE.NS', short: 'COFORGE', name: 'Coforge Ltd', sector: 'IT Services', peers: ['PERSISTENT.NS', 'LTIM.NS', 'KPITTECH.NS'] },

  // Banking & Financials
  { symbol: 'HDFCBANK.NS', short: 'HDFCBANK', name: 'HDFC Bank Ltd', sector: 'Banking', peers: ['ICICIBANK.NS', 'SBIN.NS', 'KOTAKBANK.NS', 'AXISBANK.NS'] },
  { symbol: 'ICICIBANK.NS', short: 'ICICIBANK', name: 'ICICI Bank Ltd', sector: 'Banking', peers: ['HDFCBANK.NS', 'AXISBANK.NS', 'SBIN.NS', 'KOTAKBANK.NS'] },
  { symbol: 'SBIN.NS', short: 'SBIN', name: 'State Bank of India', sector: 'Banking', peers: ['HDFCBANK.NS', 'ICICIBANK.NS', 'BANKBARODA.NS', 'PNB.NS'] },
  { symbol: 'KOTAKBANK.NS', short: 'KOTAKBANK', name: 'Kotak Mahindra Bank Ltd', sector: 'Banking', peers: ['HDFCBANK.NS', 'ICICIBANK.NS', 'AXISBANK.NS', 'INDUSINDBK.NS'] },
  { symbol: 'AXISBANK.NS', short: 'AXISBANK', name: 'Axis Bank Ltd', sector: 'Banking', peers: ['ICICIBANK.NS', 'HDFCBANK.NS', 'KOTAKBANK.NS', 'SBIN.NS'] },
  { symbol: 'INDUSINDBK.NS', short: 'INDUSINDBK', name: 'IndusInd Bank Ltd', sector: 'Banking', peers: ['AXISBANK.NS', 'KOTAKBANK.NS', 'FEDERALBNK.NS'] },
  { symbol: 'BAJFINANCE.NS', short: 'BAJFINANCE', name: 'Bajaj Finance Ltd', sector: 'NBFC', peers: ['BAJAJFINSV.NS', 'JIOFIN.NS', 'CHOLAFIN.NS', 'SHRIRAMFIN.NS'] },
  { symbol: 'BAJAJFINSV.NS', short: 'BAJAJFINSV', name: 'Bajaj Finserv Ltd', sector: 'Financial Services', peers: ['BAJFINANCE.NS', 'JIOFIN.NS', 'HDFCLIFE.NS'] },
  { symbol: 'JIOFIN.NS', short: 'JIOFIN', name: 'Jio Financial Services Ltd', sector: 'NBFC', peers: ['BAJFINANCE.NS', 'BAJAJFINSV.NS', 'CHOLAFIN.NS'] },
  { symbol: 'LICI.NS', short: 'LICI', name: 'Life Insurance Corporation of India', sector: 'Insurance', peers: ['SBILIFE.NS', 'HDFCLIFE.NS', 'ICICIPRULI.NS'] },
  { symbol: 'SBILIFE.NS', short: 'SBILIFE', name: 'SBI Life Insurance Company Ltd', sector: 'Insurance', peers: ['HDFCLIFE.NS', 'LICI.NS', 'ICICIPRULI.NS'] },
  { symbol: 'HDFCLIFE.NS', short: 'HDFCLIFE', name: 'HDFC Life Insurance Company Ltd', sector: 'Insurance', peers: ['SBILIFE.NS', 'ICICIPRULI.NS', 'LICI.NS'] },

  // Energy, Oil, Gas & Conglomerates
  { symbol: 'RELIANCE.NS', short: 'RELIANCE', name: 'Reliance Industries Ltd', sector: 'Energy & Conglomerate', peers: ['ONGC.NS', 'BPCL.NS', 'IOC.NS', 'BHARTIARTL.NS'] },
  { symbol: 'ONGC.NS', short: 'ONGC', name: 'Oil and Natural Gas Corporation Ltd', sector: 'Oil & Gas', peers: ['RELIANCE.NS', 'BPCL.NS', 'IOC.NS', 'GAIL.NS'] },
  { symbol: 'BPCL.NS', short: 'BPCL', name: 'Bharat Petroleum Corporation Ltd', sector: 'Oil & Gas', peers: ['IOC.NS', 'HINDPETRO.NS', 'RELIANCE.NS'] },
  { symbol: 'IOC.NS', short: 'IOC', name: 'Indian Oil Corporation Ltd', sector: 'Oil & Gas', peers: ['BPCL.NS', 'HINDPETRO.NS', 'ONGC.NS'] },
  { symbol: 'NTPC.NS', short: 'NTPC', name: 'NTPC Ltd', sector: 'Power', peers: ['POWERGRID.NS', 'TATAPOWER.NS', 'ADANIPOWER.NS'] },
  { symbol: 'POWERGRID.NS', short: 'POWERGRID', name: 'Power Grid Corporation of India Ltd', sector: 'Power', peers: ['NTPC.NS', 'TATAPOWER.NS', 'ADANIENSOL.NS'] },
  { symbol: 'TATAPOWER.NS', short: 'TATAPOWER', name: 'Tata Power Company Ltd', sector: 'Power', peers: ['NTPC.NS', 'ADANIPOWER.NS', 'JSWENERGY.NS'] },
  { symbol: 'ADANIENT.NS', short: 'ADANIENT', name: 'Adani Enterprises Ltd', sector: 'Conglomerate', peers: ['ADANIPORTS.NS', 'RELIANCE.NS', 'LT.NS'] },
  { symbol: 'ADANIPORTS.NS', short: 'ADANIPORTS', name: 'Adani Ports and Special Economic Zone Ltd', sector: 'Infrastructure', peers: ['ADANIENT.NS', 'CONCOR.NS', 'GMRAIRPORT.NS'] },

  // Auto & EV
  { symbol: 'TATAMOTORS.NS', short: 'TATAMOTORS', name: 'Tata Motors Ltd', sector: 'Automobiles', peers: ['M&M.NS', 'MARUTI.NS', 'BAJAJ-AUTO.NS', 'EICHERMOT.NS'] },
  { symbol: 'MARUTI.NS', short: 'MARUTI', name: 'Maruti Suzuki India Ltd', sector: 'Automobiles', peers: ['TATAMOTORS.NS', 'M&M.NS', 'HYUNDAI.NS'] },
  { symbol: 'M&M.NS', short: 'M&M', name: 'Mahindra & Mahindra Ltd', sector: 'Automobiles', peers: ['TATAMOTORS.NS', 'MARUTI.NS', 'EICHERMOT.NS'] },
  { symbol: 'BAJAJ-AUTO.NS', short: 'BAJAJ-AUTO', name: 'Bajaj Auto Ltd', sector: 'Automobiles', peers: ['EICHERMOT.NS', 'HEROMOTOCO.NS', 'TVSMOTOR.NS'] },
  { symbol: 'EICHERMOT.NS', short: 'EICHERMOT', name: 'Eicher Motors Ltd', sector: 'Automobiles', peers: ['BAJAJ-AUTO.NS', 'TVSMOTOR.NS', 'HEROMOTOCO.NS'] },
  { symbol: 'HEROMOTOCO.NS', short: 'HEROMOTOCO', name: 'Hero MotoCorp Ltd', sector: 'Automobiles', peers: ['BAJAJ-AUTO.NS', 'TVSMOTOR.NS', 'EICHERMOT.NS'] },
  { symbol: 'TVSMOTOR.NS', short: 'TVSMOTOR', name: 'TVS Motor Company Ltd', sector: 'Automobiles', peers: ['BAJAJ-AUTO.NS', 'HEROMOTOCO.NS', 'EICHERMOT.NS'] },

  // FMCG & Consumer
  { symbol: 'HINDUNILVR.NS', short: 'HINDUNILVR', name: 'Hindustan Unilever Ltd', sector: 'FMCG', peers: ['ITC.NS', 'NESTLEIND.NS', 'BRITANNIA.NS', 'DABUR.NS'] },
  { symbol: 'ITC.NS', short: 'ITC', name: 'ITC Ltd', sector: 'FMCG', peers: ['HINDUNILVR.NS', 'NESTLEIND.NS', 'BRITANNIA.NS', 'GODREJCP.NS'] },
  { symbol: 'NESTLEIND.NS', short: 'NESTLEIND', name: 'Nestle India Ltd', sector: 'FMCG', peers: ['HINDUNILVR.NS', 'BRITANNIA.NS', 'ITC.NS', 'TATACONSUM.NS'] },
  { symbol: 'BRITANNIA.NS', short: 'BRITANNIA', name: 'Britannia Industries Ltd', sector: 'FMCG', peers: ['NESTLEIND.NS', 'ITC.NS', 'HINDUNILVR.NS', 'TATACONSUM.NS'] },
  { symbol: 'TATACONSUM.NS', short: 'TATACONSUM', name: 'Tata Consumer Products Ltd', sector: 'FMCG', peers: ['BRITANNIA.NS', 'DABUR.NS', 'MARICO.NS'] },
  { symbol: 'TITAN.NS', short: 'TITAN', name: 'Titan Company Ltd', sector: 'Consumer Discretionary', peers: ['TRENT.NS', 'KALYANKJIL.NS', 'DMART.NS'] },
  { symbol: 'TRENT.NS', short: 'TRENT', name: 'Trent Ltd', sector: 'Retail', peers: ['DMART.NS', 'TITAN.NS', 'ABFRL.NS'] },
  { symbol: 'DMART.NS', short: 'DMART', name: 'Avenue Supermarts Ltd (DMart)', sector: 'Retail', peers: ['TRENT.NS', 'TITAN.NS', 'VBL.NS'] },
  { symbol: 'ASIANPAINT.NS', short: 'ASIANPAINT', name: 'Asian Paints Ltd', sector: 'Consumer Paints', peers: ['BERGEPAINT.NS', 'KANSAINER.NS', 'PIDILITIND.NS'] },

  // Telecom & New-Age Tech
  { symbol: 'BHARTIARTL.NS', short: 'BHARTIARTL', name: 'Bharti Airtel Ltd', sector: 'Telecom', peers: ['INDUSTOWER.NS', 'IDEA.NS', 'RELIANCE.NS'] },
  { symbol: 'ETERNAL.NS', short: 'ETERNAL', name: 'Eternal Ltd (formerly Zomato)', sector: 'Consumer Tech', peers: ['SWIGGY.NS', 'NYKAA.NS', 'PAYTM.NS', 'POLICYBZR.NS'] },
  { symbol: 'SWIGGY.NS', short: 'SWIGGY', name: 'Swiggy Ltd', sector: 'Consumer Tech', peers: ['ETERNAL.NS', 'NYKAA.NS', 'PAYTM.NS'] },
  { symbol: 'PAYTM.NS', short: 'PAYTM', name: 'One 97 Communications Ltd (Paytm)', sector: 'Fintech', peers: ['POLICYBZR.NS', 'ETERNAL.NS', 'BAJFINANCE.NS'] },
  { symbol: 'POLICYBZR.NS', short: 'POLICYBZR', name: 'PB Fintech Ltd (Policybazaar)', sector: 'Fintech', peers: ['PAYTM.NS', 'ETERNAL.NS', 'BAJAJFINSV.NS'] },
  { symbol: 'NYKAA.NS', short: 'NYKAA', name: 'FSN E-Commerce Ventures Ltd (Nykaa)', sector: 'Consumer Tech', peers: ['ETERNAL.NS', 'TRENT.NS', 'SWIGGY.NS'] },

  // Pharma & Healthcare
  { symbol: 'SUNPHARMA.NS', short: 'SUNPHARMA', name: 'Sun Pharmaceutical Industries Ltd', sector: 'Pharma', peers: ['CIPLA.NS', 'DRREDDY.NS', 'DIVISLAB.NS', 'LUPIN.NS'] },
  { symbol: 'CIPLA.NS', short: 'CIPLA', name: 'Cipla Ltd', sector: 'Pharma', peers: ['SUNPHARMA.NS', 'DRREDDY.NS', 'LUPIN.NS', 'AUROPHARMA.NS'] },
  { symbol: 'DRREDDY.NS', short: 'DRREDDY', name: "Dr. Reddy's Laboratories Ltd", sector: 'Pharma', peers: ['SUNPHARMA.NS', 'CIPLA.NS', 'DIVISLAB.NS'] },
  { symbol: 'DIVISLAB.NS', short: 'DIVISLAB', name: "Divi's Laboratories Ltd", sector: 'Pharma', peers: ['SUNPHARMA.NS', 'DRREDDY.NS', 'CIPLA.NS'] },
  { symbol: 'APOLLOHOSP.NS', short: 'APOLLOHOSP', name: 'Apollo Hospitals Enterprise Ltd', sector: 'Healthcare', peers: ['MAXHEALTH.NS', 'FORTIS.NS', 'MEDANTA.NS'] },

  // Metals, Infra, Defence & Capital Goods
  { symbol: 'LT.NS', short: 'LT', name: 'Larsen & Toubro Ltd', sector: 'Infrastructure & EPC', peers: ['HAL.NS', 'BEL.NS', 'SIEMENS.NS', 'ABB.NS'] },
  { symbol: 'TATASTEEL.NS', short: 'TATASTEEL', name: 'Tata Steel Ltd', sector: 'Metals & Mining', peers: ['JSWSTEEL.NS', 'HINDALCO.NS', 'SAIL.NS'] },
  { symbol: 'JSWSTEEL.NS', short: 'JSWSTEEL', name: 'JSW Steel Ltd', sector: 'Metals & Mining', peers: ['TATASTEEL.NS', 'HINDALCO.NS', 'JINDALSTEL.NS'] },
  { symbol: 'HINDALCO.NS', short: 'HINDALCO', name: 'Hindalco Industries Ltd', sector: 'Metals & Mining', peers: ['TATASTEEL.NS', 'JSWSTEEL.NS', 'VEDL.NS'] },
  { symbol: 'COALINDIA.NS', short: 'COALINDIA', name: 'Coal India Ltd', sector: 'Mining', peers: ['NMDC.NS', 'NTPC.NS', 'ONGC.NS'] },
  { symbol: 'HAL.NS', short: 'HAL', name: 'Hindustan Aeronautics Ltd', sector: 'Defence & Aerospace', peers: ['BEL.NS', 'MAZDOCK.NS', 'LT.NS'] },
  { symbol: 'BEL.NS', short: 'BEL', name: 'Bharat Electronics Ltd', sector: 'Defence & Aerospace', peers: ['HAL.NS', 'MAZDOCK.NS', 'BDL.NS'] },
  { symbol: 'ULTRACEMCO.NS', short: 'ULTRACEMCO', name: 'UltraTech Cement Ltd', sector: 'Cement', peers: ['AMBUJACEM.NS', 'SHREECEM.NS', 'GRASIM.NS'] },
  { symbol: 'GRASIM.NS', short: 'GRASIM', name: 'Grasim Industries Ltd', sector: 'Diversified', peers: ['ULTRACEMCO.NS', 'PIDILITIND.NS', 'SRF.NS'] },
  { symbol: 'IRCTC.NS', short: 'IRCTC', name: 'Indian Railway Catering and Tourism Corp Ltd', sector: 'Railways & Travel', peers: ['RVNL.NS', 'IRFC.NS', 'INDIGO.NS'] },
  { symbol: 'INDIGO.NS', short: 'INDIGO', name: 'InterGlobe Aviation Ltd (IndiGo)', sector: 'Aviation', peers: ['IRCTC.NS', 'INDHOTEL.NS'] },
  { symbol: 'DIXON.NS', short: 'DIXON', name: 'Dixon Technologies (India) Ltd', sector: 'Electronics Mfg', peers: ['AMBER.NS', 'KAYNES.NS', 'PGEL.NS'] },
  { symbol: 'IREDA.NS', short: 'IREDA', name: 'Indian Renewable Energy Development Agency Ltd', sector: 'Green Finance', peers: ['PFC.NS', 'RECLTD.NS', 'TATAPOWER.NS'] },
];

export const ALIAS_MAP = {
  ZOMATO: 'ETERNAL.NS',
  RELIANCE: 'RELIANCE.NS',
  RIL: 'RELIANCE.NS',
  SBI: 'SBIN.NS',
  HDFC: 'HDFCBANK.NS',
  ICICI: 'ICICIBANK.NS',
  INFOSYS: 'INFY.NS',
  TATA: 'TCS.NS',
  AIRTEL: 'BHARTIARTL.NS',
  MARUTI: 'MARUTI.NS',
  INDIGO: 'INDIGO.NS',
  DMART: 'DMART.NS',
};
