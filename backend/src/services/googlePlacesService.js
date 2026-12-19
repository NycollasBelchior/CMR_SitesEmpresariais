
require('dotenv').config();

const GOOGLE_API_URL = 'https://places.googleapis.com/v1/places:searchText';

async function pesquisarEmpresas(consulta, cidade) {
  const chave = process.env.GOOGLE_MAPS_API_KEY;

  if (!chave) {
    throw new Error('Chave do Google Maps não encontrada no .env');
  }

  const resposta = await fetch(GOOGLE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': chave,
      'X-Goog-FieldMask': [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.nationalPhoneNumber',
        'places.websiteUri',
        'places.googleMapsUri',
        'places.primaryType',
        'places.rating'
      ].join(',')
    },
    body: JSON.stringify({
      textQuery: `${consulta} em ${cidade}, Santa Catarina, Brasil`,
      languageCode: 'pt-BR',
      regionCode: 'BR',
      pageSize: 10
    })
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      dados.error?.message || 'Erro ao pesquisar empresas no Google Places'
    );
  }

  return (dados.places || []).map((empresa) => ({
    google_id: empresa.id,
    empresa: empresa.displayName?.text || 'Nome não informado',
    endereco: empresa.formattedAddress || null,
    telefone: empresa.nationalPhoneNumber || null,
    site: empresa.websiteUri || null,
    google_maps: empresa.googleMapsUri || null,
    segmento: empresa.primaryType || null,
    avaliacao: empresa.rating || null
  }));
}
    
module.exports = { pesquisarEmpresas };
