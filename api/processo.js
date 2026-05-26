// Vercel Serverless Function — proxy seguro para o DataJud/CNJ
// Deploy gratuito em vercel.com

export default async function handler(req, res) {
  // CORS — permite chamadas do GitHub Pages
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { numero } = req.query;
  if (!numero) {
    return res.status(400).json({ erro: 'Número do processo não informado' });
  }

  // Detecta tribunal pelo número CNJ
  const match = numero.match(/\d{7}-\d{2}\.\d{4}\.(\d{1,2})\.(\d{2})\.\d{4}/);
  if (!match) {
    return res.status(400).json({ erro: 'Número CNJ inválido' });
  }

  const J = match[1];
  const TT = match[2].replace(/^0/, '');
  const chave = `${J}.${TT}`;

  const TRIB_MAP = {
    '8.16': 'tjpr', '8.26': 'tjsp', '8.19': 'tjrj', '8.13': 'tjmg',
    '8.21': 'tjrs', '8.24': 'tjsc', '8.5':  'tjba', '8.6':  'tjce',
    '8.17': 'tjpe', '8.9':  'tjgo', '8.25': 'tjse', '8.7':  'tjdft',
    '8.8':  'tjes', '8.10': 'tjma', '8.11': 'tjmt', '8.12': 'tjms',
    '8.14': 'tjpa', '8.15': 'tjpb', '8.18': 'tjpi', '8.20': 'tjrn',
    '8.22': 'tjro', '8.23': 'tjrr', '8.27': 'tjto', '8.1':  'tjac',
    '8.2':  'tjal', '8.3':  'tjap', '8.4':  'tjam',
    '5.9':  'trt9', '5.2':  'trt2', '5.1':  'trt1', '5.3':  'trt3',
    '5.4':  'trt4', '5.5':  'trt5', '5.6':  'trt6', '5.7':  'trt7',
    '5.8':  'trt8', '5.10': 'trt10','5.11': 'trt11','5.12': 'trt12',
    '5.13': 'trt13','5.14': 'trt14','5.15': 'trt15','5.16': 'trt16',
    '5.17': 'trt17','5.18': 'trt18','5.19': 'trt19','5.20': 'trt20',
    '5.21': 'trt21','5.22': 'trt22','5.23': 'trt23','5.24': 'trt24',
    '4.1':  'trf1', '4.2':  'trf2', '4.3':  'trf3', '4.4':  'trf4',
    '4.5':  'trf5', '4.6':  'trf6',
    '3.0':  'stj',  '1.0':  'stf',  '5.0':  'tst',
  };

  const tribunal = TRIB_MAP[chave];
  if (!tribunal) {
    return res.status(404).json({ erro: `Tribunal não mapeado (J=${J}, TT=${TT})` });
  }

  const API_KEY = 'cDZHYzlZa0JadVREZDJCendQbXY6SkJlTzNjLV9TRENyQk1RdnFKZGRQdw==';
  const endpoint = `https://api-publica.datajud.cnj.jus.br/api_publica_${tribunal}/_search`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `APIKey ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: { match: { numeroProcesso: numero } },
        size: 1,
      }),
    });

    if (!response.ok) {
      return res.status(response.status).json({ 
        erro: `DataJud retornou ${response.status}`,
        tribunal 
      });
    }

    const data = await response.json();
    const hits = data?.hits?.hits || [];

    if (!hits.length) {
      return res.status(404).json({ 
        erro: 'Processo não encontrado no DataJud',
        tribunal 
      });
    }

    return res.status(200).json({ 
      ok: true,
      tribunal,
      processo: hits[0]._source 
    });

  } catch (err) {
    return res.status(500).json({ erro: err.message });
  }
}
